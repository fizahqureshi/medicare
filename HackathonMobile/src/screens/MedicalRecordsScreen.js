import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { getWithApiFallback, postWithApiFallback } from '../config/httpClient';
import { theme } from '../theme/theme';

function MedicalRecordsScreen({ navigation }) {
  const [records, setRecords] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [recordDate, setRecordDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadRecords = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getWithApiFallback('/api/records', { useAuth: true });
      setRecords(response?.data || []);
    } catch (apiError) {
      if (apiError?.response?.status === 401) {
        navigation.replace('Login');
        return;
      }
      setError(apiError?.response?.data?.message || 'Unable to load records');
    } finally {
      setLoading(false);
    }
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      loadRecords();
    }, [loadRecords])
  );

  const addRecord = async () => {
    if (!title.trim()) {
      setError('Record title is required.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      await postWithApiFallback(
        '/api/records/upload',
        {
          title: title.trim(),
          description: description.trim(),
          recordDate: recordDate.trim(),
        },
        { useAuth: true }
      );

      setSuccess('Record added successfully.');
      setTitle('');
      setDescription('');
      setRecordDate('');
      await loadRecords();
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Could not save record');
    } finally {
      setSaving(false);
    }
  };

  const renderItem = ({ item }) => (
    <View style={styles.recordCard}>
      <Text style={styles.recordTitle}>{item.title}</Text>
      {item.description ? <Text style={styles.recordDesc}>{item.description}</Text> : null}
      <Text style={styles.recordMeta}>{new Date(item.recordDate || item.createdAt).toDateString()}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1B86D4', '#0D5BA8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" color="#fff" size={21} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Medical Records</Text>
      </LinearGradient>

      <View style={styles.formCard}>
        <TextInput
          style={styles.input}
          placeholder="Record title"
          placeholderTextColor="#9AA2C5"
          value={title}
          onChangeText={text => {
            setTitle(text);
            setError('');
          }}
        />
        <TextInput
          style={styles.input}
          placeholder="Description (optional)"
          placeholderTextColor="#9AA2C5"
          value={description}
          onChangeText={setDescription}
        />
        <TextInput
          style={styles.input}
          placeholder="Record date YYYY-MM-DD (optional)"
          placeholderTextColor="#9AA2C5"
          value={recordDate}
          onChangeText={setRecordDate}
        />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        {success ? <Text style={styles.successText}>{success}</Text> : null}

        <TouchableOpacity style={styles.addButton} onPress={addRecord} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.addButtonText}>Add Record</Text>}
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={theme.colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={records}
          keyExtractor={item => item._id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={<Text style={styles.emptyText}>No records found.</Text>}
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
  formCard: {
    margin: 16,
    marginBottom: 10,
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#1B2B3F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E4F0',
    backgroundColor: '#F8F9FF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    height: 54,
    color: '#1B2B3F',
    fontSize: 15,
    marginBottom: 10,
  },
  addButton: {
    marginTop: 6,
    height: 50,
    borderRadius: 14,
    backgroundColor: '#1B86D4',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#1B86D4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  addButtonText: { color: '#FFF', fontWeight: '900', fontSize: 16, letterSpacing: 0.5 },
  errorText: { color: '#DC2626', fontWeight: '700', marginBottom: 4, fontSize: 14 },
  successText: { color: '#10B981', fontWeight: '700', marginBottom: 4, fontSize: 14 },
  listContent: { paddingHorizontal: 16, paddingBottom: 26 },
  recordCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#1B2B3F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  recordTitle: { color: '#1B2B3F', fontSize: 16, fontWeight: '900' },
  recordDesc: { color: '#6B7F95', marginTop: 4, fontWeight: '600' },
  recordMeta: { color: '#93A0C7', marginTop: 8, fontWeight: '700', fontSize: 12 },
  emptyText: { color: '#6B7F95', textAlign: 'center', marginTop: 20, fontWeight: '600', fontSize: 15 },
  loader: { marginTop: 24 },
});

export default MedicalRecordsScreen;
