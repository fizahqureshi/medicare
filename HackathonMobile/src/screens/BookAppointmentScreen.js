import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { getWithApiFallback, postWithApiFallback } from '../config/httpClient';
import { theme } from '../theme/theme';
import ScreenLoader from '../components/ScreenLoader';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toIsoDate = date => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const buildMonthDays = monthDate => {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);

  const cells = [];
  for (let i = 0; i < first.getDay(); i += 1) {
    cells.push(null);
  }

  for (let day = 1; day <= last.getDate(); day += 1) {
    const date = new Date(year, month, day);
    cells.push({
      key: toIsoDate(date),
      day,
      iso: toIsoDate(date),
      date,
    });
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return cells;
};

function BookAppointmentScreen({ navigation }) {
  const [patientId, setPatientId] = useState('');
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [visibleMonth, setVisibleMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedTime, setSelectedTime] = useState('');
  const [problemDescription, setProblemDescription] = useState('');

  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const monthCells = useMemo(() => buildMonthDays(visibleMonth), [visibleMonth]);

  const loadInitialData = useCallback(async () => {
    try {
      setLoadingDoctors(true);
      setError('');
      const [doctorResponse, profileResponse] = await Promise.all([
        getWithApiFallback('/api/appointments/doctors'),
        getWithApiFallback('/api/user/profile', { useAuth: true }),
      ]);

      setDoctors(doctorResponse?.data?.doctors || []);
      setPatientId(profileResponse?.data?.id || profileResponse?.data?._id || '');
    } catch (apiError) {
      if (apiError?.response?.status === 401) {
        navigation.replace('Login');
        return;
      }
      setError(apiError?.response?.data?.message || 'Unable to load doctors right now.');
    } finally {
      setLoadingDoctors(false);
    }
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      loadInitialData();
    }, [loadInitialData])
  );

  const fetchSlots = useCallback(async (doctor, dateIso) => {
    if (!doctor || !dateIso) {
      return;
    }

    try {
      setLoadingSlots(true);
      setError('');

      const response = await getWithApiFallback(
        `/api/appointments/availability?doctorId=${encodeURIComponent(doctor.id)}&date=${encodeURIComponent(dateIso)}`,
        { useAuth: true }
      );

      const slots = response?.data?.availableSlots || [];
      setAvailableSlots(slots);
      if (slots.length === 0) {
        Alert.alert('No Slots Available', 'This date is fully booked. Please select another date.');
      }
    } catch (apiError) {
      setAvailableSlots([]);
      setError(apiError?.response?.data?.message || 'Unable to fetch available slots.');
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  const onSelectDoctor = doctor => {
    setSelectedDoctor(doctor);
    setSelectedDate('');
    setSelectedTime('');
    setAvailableSlots([]);
    setProblemDescription('');
    setSuccess('');
    setError('');
  };

  const onSelectDate = dateCell => {
    if (!selectedDoctor || !dateCell) {
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const selected = new Date(dateCell.date);
    selected.setHours(0, 0, 0, 0);

    if (selected < today) {
      setError('Please select today or a future date.');
      return;
    }

    setSelectedDate(dateCell.iso);
    setSelectedTime('');
    setSuccess('');
    setError('');
    fetchSlots(selectedDoctor, dateCell.iso);
  };

  const validateBooking = () => {
    if (!selectedDoctor) {
      setError('Please select a doctor.');
      return false;
    }
    if (!selectedDate) {
      setError('Please select a date.');
      return false;
    }
    if (!selectedTime) {
      setError('Please select a time slot.');
      return false;
    }
    if (!problemDescription.trim()) {
      setError('Please enter a short problem description.');
      return false;
    }
    return true;
  };

  const onBookAppointment = async () => {
    if (!validateBooking()) {
      return;
    }

    try {
      setBooking(true);
      setError('');
      setSuccess('');

      const response = await postWithApiFallback(
        '/api/appointments/book',
        {
          patientId,
          doctorId: selectedDoctor.id,
          date: selectedDate,
          time: selectedTime,
          problemDescription: problemDescription.trim(),
          status: 'pending',
        },
        { useAuth: true }
      );

      setSuccess(response?.data?.message || 'Appointment request sent successfully.');
      Alert.alert('Success', 'Appointment request sent successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (apiError) {
      if (apiError?.response?.status === 401) {
        navigation.replace('Login');
        return;
      }
      setError(apiError?.response?.data?.message || 'Failed to book appointment.');
    } finally {
      setBooking(false);
    }
  };

  const monthLabel = visibleMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const renderDoctor = ({ item }) => {
    const selected = selectedDoctor?.id === item.id;
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        style={[styles.doctorCard, selected && styles.doctorCardActive]}
        onPress={() => onSelectDoctor(item)}
      >
        <Image source={{ uri: item.profileImage }} style={styles.avatar} />
        <View style={styles.doctorMeta}>
          <Text style={styles.doctorName}>{item.name}</Text>
          <Text style={styles.doctorSpecialization}>{item.specialization}</Text>
          <Text style={styles.doctorExperience}>{item.experienceYears}+ years experience</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1B86D4" />

      <LinearGradient colors={['#1B86D4', '#0D5BA8']} style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color="#fff" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Book Slot</Text>
          <Text style={styles.headerSubtitle}>Choose doctor, date, time and issue</Text>
        </View>
      </LinearGradient>

      {loadingDoctors ? (
        <ScreenLoader title="Loading Doctors" subtitle="Preparing appointment form..." />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionTitle}>Select Doctor</Text>
          <FlatList
            data={doctors}
            keyExtractor={item => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            renderItem={renderDoctor}
            contentContainerStyle={styles.doctorsList}
          />
          {!selectedDoctor && (
            <Text style={styles.helperText}>Select your healthcare provider</Text>
          )}

          {selectedDoctor ? (
            <>
              <View style={styles.sectionTopRow}>
                <Text style={styles.sectionTitle}>Select Date</Text>
                <View style={styles.monthSwitcher}>
                  <TouchableOpacity
                    onPress={() =>
                      setVisibleMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
                    }
                  >
                    <Ionicons name="chevron-back" size={18} color="#1B86D4" />
                  </TouchableOpacity>
                  <Text style={styles.monthLabel}>{monthLabel}</Text>
                  <TouchableOpacity
                    onPress={() =>
                      setVisibleMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
                    }
                  >
                    <Ionicons name="chevron-forward" size={18} color="#1B86D4" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.calendarCard}>
                <View style={styles.weekRow}>
                  {WEEKDAY_LABELS.map(day => (
                    <Text key={day} style={styles.weekDayText}>
                      {day}
                    </Text>
                  ))}
                </View>

                <View style={styles.daysGrid}>
                  {monthCells.map((cell, index) => {
                    if (!cell) {
                      return <View key={`empty-${index}`} style={styles.dayCell} />;
                    }

                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const selected = selectedDate === cell.iso;
                    const disabled = cell.date < today;

                    return (
                      <TouchableOpacity
                        key={cell.key}
                        style={[styles.dayCell, selected && styles.dayCellActive, disabled && styles.dayCellDisabled]}
                        onPress={() => onSelectDate(cell)}
                        disabled={disabled}
                      >
                        <Text
                          style={[
                            styles.dayText,
                            selected && styles.dayTextActive,
                            disabled && styles.dayTextDisabled,
                          ]}
                        >
                          {cell.day}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <Text style={styles.sectionTitle}>Available Time Slots</Text>
              {loadingSlots ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="small" color="#1B86D4" />
                  <Text style={styles.loadingText}>Fetching available slots...</Text>
                </View>
              ) : (
                <View style={styles.slotsWrap}>
                  {availableSlots.map(slot => (
                    <TouchableOpacity
                      key={slot}
                      style={[styles.slotChip, selectedTime === slot && styles.slotChipActive]}
                      onPress={() => {
                        setSelectedTime(slot);
                        setError('');
                      }}
                    >
                      <Text style={[styles.slotText, selectedTime === slot && styles.slotTextActive]}>{slot}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={styles.sectionTitle}>Problem Description</Text>
              <TextInput
                style={styles.problemInput}
                multiline
                numberOfLines={4}
                maxLength={500}
                value={problemDescription}
                onChangeText={setProblemDescription}
                placeholder="Briefly describe your issue..."
                placeholderTextColor={theme.colors.textSecondary}
              />

              {error ? <Text style={styles.errorText}>{error}</Text> : null}
              {success ? <Text style={styles.successText}>{success}</Text> : null}

              <TouchableOpacity
                style={[styles.bookButton, booking && styles.bookButtonDisabled]}
                onPress={onBookAppointment}
                disabled={booking}
              >
                <LinearGradient colors={['#1B86D4', '#0D5BA8']} style={styles.bookButtonInner}>
                  {booking ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <Ionicons name="calendar" color="#fff" size={18} />
                      <Text style={styles.bookButtonText}>Book Appointment</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingTop: 54,
    paddingBottom: 20,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.24)',
  },
  headerTitle: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 21,
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.86)',
    marginTop: 2,
    fontSize: 13,
    fontWeight: '600',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    marginBottom: 10,
    marginTop: 10,
  },
  doctorsList: {
    paddingBottom: 6,
    gap: 10,
  },
  doctorCard: {
    width: 230,
    borderRadius: theme.radius.lg,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  doctorCardActive: {
    borderColor: '#1B86D4',
    backgroundColor: '#E8F4F8',
  },
  helperText: {
    color: '#6B7F95',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#DCE4FF',
  },
  doctorMeta: {
    marginLeft: 10,
    flex: 1,
  },
  doctorName: {
    color: theme.colors.textPrimary,
    fontWeight: '800',
    fontSize: 14,
  },
  doctorSpecialization: {
    color: '#1B86D4',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 3,
  },
  doctorExperience: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 3,
  },
  sectionTopRow: {
    marginTop: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  monthSwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 8,
  },
  monthLabel: {
    color: theme.colors.textPrimary,
    fontWeight: '700',
    fontSize: 12,
    minWidth: 90,
    textAlign: 'center',
  },
  calendarCard: {
    backgroundColor: '#fff',
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekDayText: {
    flex: 1,
    textAlign: 'center',
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    marginBottom: 6,
  },
  dayCellActive: {
    backgroundColor: '#1B86D4',
  },
  dayCellDisabled: {
    opacity: 0.35,
  },
  dayText: {
    color: theme.colors.textPrimary,
    fontWeight: '700',
    fontSize: 13,
  },
  dayTextActive: {
    color: '#fff',
  },
  dayTextDisabled: {
    color: theme.colors.textSecondary,
  },
  loadingBox: {
    backgroundColor: '#fff',
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    color: theme.colors.textSecondary,
    fontWeight: '600',
    fontSize: 13,
  },
  slotsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  slotChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  slotChipActive: {
    backgroundColor: '#1B86D4',
    borderColor: '#1B86D4',
  },
  slotText: {
    color: theme.colors.textPrimary,
    fontWeight: '700',
    fontSize: 12,
  },
  slotTextActive: {
    color: '#fff',
  },
  problemInput: {
    minHeight: 100,
    backgroundColor: '#fff',
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    textAlignVertical: 'top',
    color: theme.colors.textPrimary,
    fontWeight: '600',
    fontSize: 14,
  },
  errorText: {
    color: '#DC2626',
    marginTop: 10,
    fontWeight: '700',
  },
  successText: {
    color: '#10B981',
    marginTop: 10,
    fontWeight: '700',
  },
  bookButton: {
    marginTop: 16,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
  },
  bookButtonDisabled: {
    opacity: 0.7,
  },
  bookButtonInner: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bookButtonText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 15,
  },
});

export default BookAppointmentScreen;
