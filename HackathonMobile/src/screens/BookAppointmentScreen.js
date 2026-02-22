import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  FlatList,
  StatusBar,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { getWithApiFallback, postWithApiFallback } from '../config/httpClient';

function BookAppointmentScreen({ navigation }) {
  // Step 1: Doctor Selection
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [loadingDoctors, setLoadingDoctors] = useState(false);

  // Step 2: Time Slot Selection
  const [selectedDate, setSelectedDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedTime, setSelectedTime] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);

  // UI States
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [step, setStep] = useState(1); // 1: Doctor Selection, 2: Time Selection

  // Generate dates from today to 7 days ahead
  const availableDates = useMemo(() => {
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      const formatted = date.toISOString().split('T')[0];
      dates.push({
        date: formatted,
        label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      });
    }
    return dates;
  }, []);

  // Load doctors on screen focus
  const loadDoctors = useCallback(async () => {
    try {
      setLoadingDoctors(true);
      const response = await getWithApiFallback('/api/appointments/doctors');
      setDoctors(response?.data?.doctors || []);
    } catch (err) {
      console.log('Error loading doctors');
    } finally {
      setLoadingDoctors(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDoctors();
    }, [loadDoctors])
  );

  // Fetch available slots when date changes
  const fetchAvailableSlots = useCallback(async (doctor, date) => {
    if (!doctor || !date) return;

    try {
      setLoadingSlots(true);
      const response = await getWithApiFallback(
        `/api/appointments/availability?doctorName=${encodeURIComponent(doctor.name)}&date=${encodeURIComponent(date)}`,
        { useAuth: true }
      );
      const slots = response?.data?.availableSlots || [];
      setAvailableSlots(slots);
    } catch (err) {
      setError('Could not fetch available slots');
      setAvailableSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  // Handle doctor selection
  const handleSelectDoctor = useCallback((doctor) => {
    setSelectedDoctor(doctor);
    setSelectedDate(availableDates[0].date); // Select today by default
    setSelectedTime('');
    setAvailableSlots([]);
    setError('');
    setSuccess('');
    setStep(2);
    
    // Fetch slots for today
    fetchAvailableSlots(doctor, availableDates[0].date);
  }, [availableDates, fetchAvailableSlots]);

  // Handle date change
  const handleSelectDate = useCallback((date) => {
    setSelectedDate(date);
    setSelectedTime('');
    setError('');
    fetchAvailableSlots(selectedDoctor, date);
  }, [selectedDoctor, fetchAvailableSlots]);

  // Book appointment
  const handleBookAppointment = async () => {
    if (!selectedDoctor || !selectedDate || !selectedTime) {
      setError('Please complete all selections');
      return;
    }

    try {
      setBooking(true);
      setError('');

      await postWithApiFallback(
        '/api/appointments/book',
        {
          doctorName: selectedDoctor.name,
          date: selectedDate,
          time: selectedTime,
        },
        { useAuth: true }
      );

      setSuccess('✓ Appointment booked successfully!');
      setTimeout(() => {
        navigation.goBack();
      }, 1500);
    } catch (err) {
      if (err?.response?.status === 401) {
        navigation.replace('Login');
        return;
      }
      setError(err?.response?.data?.message || 'Booking failed. Try again.');
    } finally {
      setBooking(false);
    }
  };

  // STEP 1: Doctor Selection Screen
  if (step === 1) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#1B86D4" />
        
        {/* Header */}
        <LinearGradient
          colors={['#1B86D4', '#0D5BA8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" color="#fff" size={24} />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Book Appointment</Text>
            <Text style={styles.headerSubtitle}>Select your doctor</Text>
          </View>
        </LinearGradient>

        {/* Doctor List */}
        {loadingDoctors ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#1B86D4" />
          </View>
        ) : doctors.length === 0 ? (
          <View style={styles.centerContainer}>
            <Ionicons name="medical" size={64} color="#CBD5E1" />
            <Text style={styles.emptyText}>No doctors available</Text>
          </View>
        ) : (
          <FlatList
            data={doctors}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.doctorCard}
                onPress={() => handleSelectDoctor(item)}
                activeOpacity={0.8}
              >
                <View style={styles.doctorCardIcon}>
                  <Ionicons name="medical" size={32} color="#1B86D4" />
                </View>
                <View style={styles.doctorCardContent}>
                  <Text style={styles.doctorCardName}>{item.name}</Text>
                  <Text style={styles.doctorCardField}>{item.field}</Text>
                  <Text style={styles.doctorCardExp}>{item.experience}</Text>
                </View>
                <Ionicons name="chevron-forward" size={24} color="#1B86D4" />
              </TouchableOpacity>
            )}
            contentContainerStyle={styles.doctorsList}
            scrollEnabled={true}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    );
  }

  // STEP 2: Date & Time Selection Screen
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1B86D4" />

      {/* Header */}
      <LinearGradient
        colors={['#1B86D4', '#0D5BA8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => {
            setStep(1);
            setSelectedDoctor(null);
            setSelectedDate('');
            setSelectedTime('');
            setAvailableSlots([]);
          }}
        >
          <Ionicons name="arrow-back" color="#fff" size={24} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>{selectedDoctor?.name}</Text>
          <Text style={styles.headerSubtitle}>{selectedDoctor?.field}</Text>
        </View>
      </LinearGradient>

      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        {/* Date Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Date</Text>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dateList}
          >
            {availableDates.map((item) => (
              <TouchableOpacity
                key={item.date}
                style={[
                  styles.dateButton,
                  selectedDate === item.date && styles.dateButtonActive,
                ]}
                onPress={() => handleSelectDate(item.date)}
              >
                <Text
                  style={[
                    styles.dateButtonText,
                    selectedDate === item.date && styles.dateButtonTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Available Slots */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Time</Text>
          
          {loadingSlots ? (
            <View style={styles.loadingSlots}>
              <ActivityIndicator size="large" color="#1B86D4" />
              <Text style={styles.loadingText}>Fetching available slots...</Text>
            </View>
          ) : availableSlots.length === 0 ? (
            <View style={styles.noSlotsContainer}>
              <Ionicons name="calendar-clear" size={48} color="#CBD5E1" />
              <Text style={styles.noSlotsText}>No available slots for this date</Text>
              <Text style={styles.noSlotsSubtext}>Try selecting another date</Text>
            </View>
          ) : (
            <View style={styles.slotsGrid}>
              {availableSlots.map((slot) => (
                <TouchableOpacity
                  key={slot}
                  style={[
                    styles.slotButton,
                    selectedTime === slot && styles.slotButtonActive,
                  ]}
                  onPress={() => {
                    setSelectedTime(slot);
                    setError('');
                  }}
                >
                  <Ionicons
                    name="time"
                    size={20}
                    color={selectedTime === slot ? '#fff' : '#1B86D4'}
                  />
                  <Text
                    style={[
                      styles.slotButtonText,
                      selectedTime === slot && styles.slotButtonTextActive,
                    ]}
                  >
                    {slot}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Messages */}
        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={20} color="#DC2626" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {success ? (
          <View style={styles.successBox}>
            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            <Text style={styles.successText}>{success}</Text>
          </View>
        ) : null}

        {/* Booking Summary */}
        {selectedTime && (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Appointment Details</Text>
            
            <View style={styles.summaryRow}>
              <View style={styles.summaryIcon}>
                <Ionicons name="medical" size={18} color="#1B86D4" />
              </View>
              <View style={styles.summaryInfo}>
                <Text style={styles.summaryLabel}>Doctor</Text>
                <Text style={styles.summaryValue}>{selectedDoctor?.name}</Text>
              </View>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.summaryRow}>
              <View style={styles.summaryIcon}>
                <Ionicons name="calendar" size={18} color="#1B86D4" />
              </View>
              <View style={styles.summaryInfo}>
                <Text style={styles.summaryLabel}>Date</Text>
                <Text style={styles.summaryValue}>
                  {new Date(selectedDate).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </Text>
              </View>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.summaryRow}>
              <View style={styles.summaryIcon}>
                <Ionicons name="time" size={18} color="#1B86D4" />
              </View>
              <View style={styles.summaryInfo}>
                <Text style={styles.summaryLabel}>Time</Text>
                <Text style={styles.summaryValue}>{selectedTime}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Confirm Button */}
        {selectedTime && (
          <TouchableOpacity
            style={styles.confirmButton}
            onPress={handleBookAppointment}
            disabled={booking}
          >
            <LinearGradient
              colors={['#1B86D4', '#0D5BA8']}
              style={styles.confirmButtonGradient}
            >
              {booking ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="checkmark-done" size={22} color="#fff" />
                  <Text style={styles.confirmButtonText}>Confirm Booking</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4F8',
  },

  // Header Styles
  header: {
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 2,
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    fontWeight: '600',
  },

  // Step 1: Doctor List
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B7F95',
    marginTop: 16,
  },
  doctorsList: {
    paddingHorizontal: 12,
    paddingVertical: 16,
    paddingBottom: 30,
  },
  doctorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 4,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  doctorCardIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: 'rgba(27, 134, 212, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  doctorCardContent: {
    flex: 1,
  },
  doctorCardName: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 4,
  },
  doctorCardField: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1B86D4',
    marginBottom: 2,
  },
  doctorCardExp: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7F95',
  },

  // Step 2: Date & Time Selection
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingBottom: 30,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 12,
    letterSpacing: 0.3,
  },

  // Date Selection
  dateList: {
    paddingRight: 16,
  },
  dateButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginRight: 10,
    borderWidth: 1.5,
    borderColor: '#E0E4F0',
    minWidth: 90,
    alignItems: 'center',
  },
  dateButtonActive: {
    backgroundColor: '#1B86D4',
    borderColor: '#0D5BA8',
  },
  dateButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7F95',
  },
  dateButtonTextActive: {
    color: '#FFFFFF',
  },

  // Time Slots
  loadingSlots: {
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7F95',
    fontWeight: '600',
  },
  noSlotsContainer: {
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noSlotsText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#6B7F95',
    marginTop: 12,
  },
  noSlotsSubtext: {
    fontSize: 13,
    color: '#9AA2C5',
    marginTop: 4,
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  slotButton: {
    flex: 1,
    minWidth: '32%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#1B86D4',
    paddingVertical: 14,
    alignItems: 'center',
    gap: 6,
  },
  slotButtonActive: {
    backgroundColor: '#1B86D4',
    borderColor: '#0D5BA8',
  },
  slotButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1B86D4',
  },
  slotButtonTextActive: {
    color: '#FFFFFF',
  },

  // Messages
  errorBox: {
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#DC2626',
  },
  errorText: {
    color: '#991B1B',
    fontWeight: '700',
    fontSize: 13,
    flex: 1,
  },
  successBox: {
    backgroundColor: '#DCFCE7',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
  },
  successText: {
    color: '#065F46',
    fontWeight: '700',
    fontSize: 13,
    flex: 1,
  },

  // Summary Card
  summaryCard: {
    backgroundColor: '#F0F9FF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#1B86D4',
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 14,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 10,
  },
  summaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(27, 134, 212, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  summaryInfo: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7F95',
    marginBottom: 2,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1B2B3F',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: 'rgba(27, 134, 212, 0.15)',
    marginVertical: 4,
  },

  // Confirm Button
  confirmButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
  },
  confirmButtonGradient: {
    paddingVertical: 16,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 16,
    letterSpacing: 0.3,
  },
});

export default BookAppointmentScreen;
