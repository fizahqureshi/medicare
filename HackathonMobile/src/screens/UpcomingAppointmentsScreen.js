import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { getWithApiFallback, putWithApiFallback } from '../config/httpClient';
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
      <View style={styles.itemTop}>
        <Text style={styles.doctor}>{item.doctorName}</Text>
        <Text style={styles.status}>{item.status}</Text>
      </View>
      <View style={styles.row}>
        <Ionicons name="calendar-outline" size={16} color={theme.colors.textSecondary} />
        <Text style={styles.metaText}>{new Date(item.date).toDateString()}</Text>
      </View>
      <View style={styles.row}>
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
      <LinearGradient colors={['#1B86D4', '#0D5BA8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" color="#fff" size={21} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Upcoming</Text>
      </LinearGradient>

      {loading ? (
        <ActivityIndicator color={theme.colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={appointments}
          keyExtractor={item => item._id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />}
          ListEmptyComponent={<Text style={styles.emptyText}>No upcoming appointments.</Text>}
          ListHeaderComponent={error ? <Text style={styles.errorText}>{error}</Text> : null}
          renderItem={renderItem}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    paddingTop: 60,
    paddingHorizontal: 18,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 10,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { color: '#FFF', fontSize: 24, fontWeight: '900' },
  listContent: { padding: 16, paddingBottom: 30 },
  itemCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#1B2B3F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  doctor: { color: '#1B2B3F', fontSize: 17, fontWeight: '900' },
  status: { color: '#1B86D4', fontWeight: '900', fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  metaText: { marginLeft: 6, color: '#6B7F95', fontWeight: '600', fontSize: 14 },
  cancelButton: {
    marginTop: 12,
    borderRadius: 14,
    backgroundColor: '#FEE2E2',
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelText: { color: '#DC2626', fontWeight: '900', fontSize: 14, letterSpacing: 0.5 },
  emptyText: {
    color: '#6B7F95',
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
  loader: {
    marginTop: 24,
  },
});

export default UpcomingAppointmentsScreen;
