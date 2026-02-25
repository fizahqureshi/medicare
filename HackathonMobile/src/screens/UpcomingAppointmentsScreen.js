import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  RefreshControl,
  Image,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { getWithApiFallback, putWithApiFallback } from '../config/httpClient';
import ScreenLoader from '../components/ScreenLoader';
import { theme } from '../theme/theme';

function UpcomingAppointmentsScreen({ navigation }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadAppointments = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getWithApiFallback('/api/appointments/upcoming', { useAuth: true });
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

  const cancelAppointment = async id => {
    try {
      await putWithApiFallback(`/api/appointments/${id}/cancel`, {}, { useAuth: true });
      await loadAppointments();
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Cancel failed');
    }
  };

  const renderItem = ({ item }) => (
    <View style={styles.itemCard}>
      <View style={styles.profileRow}>
        <Image source={{ uri: item.profileImage }} style={styles.avatar} />
        <View style={styles.doctorMeta}>
          <Text style={styles.doctor}>{item.doctorName}</Text>
          <Text style={styles.specialization}>{item.specialization}</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Confirmed</Text>
        </View>
      </View>
      <View style={styles.metaRow}>
        <Ionicons name="calendar-outline" size={16} color={theme.colors.textSecondary} />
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
        <Ionicons name="time-outline" size={16} color={theme.colors.textSecondary} />
        <Text style={styles.metaText}>{item.time}</Text>
      </View>
      <TouchableOpacity style={styles.cancelButton} onPress={() => cancelAppointment(item._id)}>
        <Text style={styles.cancelText}>Cancel Appointment</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      {loading && appointments.length === 0 ? (
        <ScreenLoader title="Loading Appointments" subtitle="Fetching upcoming appointments..." />
      ) : (
        <>
      <LinearGradient colors={['#1B86D4', '#0D5BA8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" color="#fff" size={20} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Upcoming Appointments</Text>
          <Text style={styles.headerSubtitle}>Confirmed visits</Text>
        </View>
      </LinearGradient>

      <FlatList
        data={appointments}
        keyExtractor={item => item._id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#1B86D4" />}
        ListEmptyComponent={<Text style={styles.emptyText}>No upcoming appointments.</Text>}
        ListHeaderComponent={error ? <Text style={styles.errorText}>{error}</Text> : null}
        renderItem={renderItem}
      />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    paddingTop: 56,
    paddingHorizontal: 16,
    paddingBottom: 18,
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
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: '900' },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    marginTop: 2,
    fontWeight: '600',
  },
  listContent: { padding: 16, paddingBottom: 30 },
  itemCard: {
    backgroundColor: '#FFF',
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
    marginBottom: 12,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#DCE4FF',
  },
  doctorMeta: {
    marginLeft: 10,
    flex: 1,
  },
  doctor: { color: theme.colors.textPrimary, fontSize: 14, fontWeight: '800' },
  specialization: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  badge: {
    backgroundColor: '#E6F4FF',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  badgeText: {
    color: '#0077CC',
    fontSize: 11,
    fontWeight: '800',
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  metaText: { marginLeft: 6, color: theme.colors.textSecondary, fontWeight: '600', fontSize: 13 },
  cancelButton: {
    marginTop: 12,
    borderRadius: theme.radius.md,
    backgroundColor: '#FEE2E2',
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelText: { color: '#DC2626', fontWeight: '900', fontSize: 14, letterSpacing: 0.5 },
  emptyText: {
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 24,
    fontWeight: '600',
    fontSize: 15,
  },
  errorText: {
    color: '#DC2626',
    marginBottom: 12,
    fontWeight: '700',
    fontSize: 14,
  },
});

export default UpcomingAppointmentsScreen;
