import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { getWithApiFallback } from '../config/httpClient';
import { theme } from '../theme/theme';

function AppointmentHistoryScreen({ navigation }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getWithApiFallback('/api/appointments/history', { useAuth: true });
      setAppointments(response?.data || []);
    } catch (apiError) {
      if (apiError?.response?.status === 401) {
        navigation.replace('Login');
        return;
      }
      setError(apiError?.response?.data?.message || 'Unable to load history');
    } finally {
      setLoading(false);
    }
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadHistory();
    setRefreshing(false);
  };

  const renderItem = ({ item }) => (
    <View style={styles.itemCard}>
      <Text style={styles.doctor}>{item.doctorName}</Text>
      <Text style={styles.meta}>{new Date(item.date).toDateString()} • {item.time}</Text>
      <Text style={[styles.badge, item.status === 'Completed' ? styles.completed : styles.cancelled]}>{item.status}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1B86D4', '#0D5BA8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" color="#fff" size={21} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Appointment History</Text>
      </LinearGradient>

      {loading ? (
        <ActivityIndicator color={theme.colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={appointments}
          keyExtractor={item => item._id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />}
          ListEmptyComponent={<Text style={styles.emptyText}>No past appointments yet.</Text>}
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
  doctor: { color: '#1B2B3F', fontSize: 17, fontWeight: '900' },
  meta: { color: '#6B7F95', marginTop: 6, fontWeight: '600', fontSize: 14 },
  badge: {
    marginTop: 10,
    paddingVertical: 6,
    borderRadius: 10,
    textAlign: 'center',
    fontWeight: '800',
    fontSize: 12,
  },
  completed: {
    backgroundColor: '#ECFDF5',
    color: '#10B981',
  },
  cancelled: {
    backgroundColor: '#FEE2E2',
    color: '#DC2626',
  },
  emptyText: { color: '#6B7F95', textAlign: 'center', marginTop: 24, fontWeight: '600', fontSize: 15 },
  errorText: { color: '#DC2626', marginBottom: 12, fontWeight: '700', fontSize: 14 },
  loader: { marginTop: 24 },
});

export default AppointmentHistoryScreen;
