import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { getWithApiFallback } from '../config/httpClient';
import { theme } from '../theme/theme';
import ScreenLoader from '../components/ScreenLoader';

const TABS = ['Upcoming', 'Pending', 'History'];

const normalizeStatus = status => `${status || ''}`.toLowerCase();

const getStartOfToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

const getBadgeStyle = status => {
  const value = normalizeStatus(status);

  if (value === 'confirmed') {
    return {
      bg: '#E6F4FF',
      color: '#0077CC',
      label: 'Confirmed',
    };
  }

  if (value === 'pending') {
    return {
      bg: '#FFF7E8',
      color: '#B86D00',
      label: 'Pending',
    };
  }

  if (value === 'completed') {
    return {
      bg: '#E8FBF4',
      color: '#0F9F6E',
      label: 'Completed',
    };
  }

  return {
    bg: '#FFEDEE',
    color: '#C52C2C',
    label: 'Cancelled',
  };
};

function AppointmentHistoryScreen({ navigation }) {
  const [appointments, setAppointments] = useState([]);
  const [activeTab, setActiveTab] = useState('Upcoming');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadAppointments = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getWithApiFallback('/api/appointments', { useAuth: true });
      setAppointments(response?.data || []);
    } catch (apiError) {
      if (apiError?.response?.status === 401) {
        navigation.replace('Login');
        return;
      }
      setError(apiError?.response?.data?.message || 'Unable to load appointments');
    } finally {
      setLoading(false);
    }
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      loadAppointments();
    }, [loadAppointments])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAppointments();
    setRefreshing(false);
  };

  const filteredAppointments = useMemo(() => {
    const todayStart = getStartOfToday();

    return appointments.filter(item => {
      const status = normalizeStatus(item.status);
      const appointmentDate = new Date(item.date);

      if (activeTab === 'Pending') {
        return status === 'pending';
      }

      if (activeTab === 'Upcoming') {
        return status === 'confirmed' && appointmentDate >= todayStart;
      }

      return (
        status === 'completed' ||
        status === 'cancelled' ||
        appointmentDate < todayStart
      );
    });
  }, [activeTab, appointments]);

  const renderItem = ({ item }) => {
    const badge = getBadgeStyle(item.status);

    return (
      <View style={styles.card}>
        <View style={styles.cardTopRow}>
          <View style={styles.profileBlock}>
            <Image source={{ uri: item.profileImage }} style={styles.avatar} />
            <View>
              <Text style={styles.doctorName}>{item.doctorName || 'Doctor'}</Text>
              <Text style={styles.specialization}>{item.specialization || 'General Practice'}</Text>
            </View>
          </View>
          <View style={[styles.badge, { backgroundColor: badge.bg }]}> 
            <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Ionicons name="calendar-outline" size={15} color={theme.colors.textSecondary} />
          <Text style={styles.metaText}>
            {new Date(item.date).toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </Text>
        </View>

        <View style={styles.metaRow}>
          <Ionicons name="time-outline" size={15} color={theme.colors.textSecondary} />
          <Text style={styles.metaText}>{item.time}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {loading && appointments.length === 0 ? (
        <ScreenLoader title="Loading Appointments" subtitle="Fetching your latest bookings..." />
      ) : (
        <>
          <LinearGradient colors={['#1B86D4', '#0D5BA8']} style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" color="#fff" size={20} />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>My Appointments</Text>
              <Text style={styles.headerSubtitle}>Track pending, upcoming and history</Text>
            </View>
          </LinearGradient>

          <View style={styles.tabRow}>
            {TABS.map(tab => {
              const active = tab === activeTab;
              return (
                <TouchableOpacity
                  key={tab}
                  style={[styles.tabButton, active && styles.tabButtonActive]}
                  onPress={() => setActiveTab(tab)}
                >
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <FlatList
            data={filteredAppointments}
            keyExtractor={item => item._id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={theme.colors.primary}
              />
            }
            ListHeaderComponent={error ? <Text style={styles.errorText}>{error}</Text> : null}
            ListEmptyComponent={<Text style={styles.emptyText}>No appointments in this section.</Text>}
            renderItem={renderItem}
          />
        </>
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
    paddingTop: 56,
    paddingBottom: 18,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.24)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    marginTop: 2,
    fontWeight: '600',
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
    gap: 8,
  },
  tabButton: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: '#fff',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabButtonActive: {
    backgroundColor: '#1B86D4',
    borderColor: '#1B86D4',
  },
  tabText: {
    color: theme.colors.textPrimary,
    fontWeight: '700',
    fontSize: 13,
  },
  tabTextActive: {
    color: '#fff',
  },
  listContent: {
    padding: 16,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: theme.radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 12,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  profileBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#DCE4FF',
  },
  doctorName: {
    color: theme.colors.textPrimary,
    fontWeight: '800',
    fontSize: 14,
  },
  specialization: {
    color: theme.colors.textSecondary,
    fontWeight: '600',
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  metaText: {
    marginLeft: 6,
    color: theme.colors.textSecondary,
    fontWeight: '600',
    fontSize: 13,
  },
  emptyText: {
    textAlign: 'center',
    color: theme.colors.textSecondary,
    marginTop: 20,
    fontWeight: '600',
  },
  errorText: {
    color: '#DC2626',
    marginBottom: 10,
    fontWeight: '700',
  },
});

export default AppointmentHistoryScreen;
