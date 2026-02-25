import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { getWithApiFallback, postWithApiFallback, deleteWithApiFallback } from '../config/httpClient';
import { theme } from '../theme/theme';
import ScreenLoader from '../components/ScreenLoader';

const TABS = ['Prescriptions', 'Reports', 'Lab Tests', 'Vaccination'];
const RECORD_TYPES = {
  Prescriptions: 'Prescription',
  Reports: 'Report',
  'Lab Tests': 'Lab Test',
  Vaccination: 'Vaccination',
};

function MedicalRecordsScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [records, setRecords] = useState([]);
  const [activeTab, setActiveTab] = useState('Prescriptions');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [title, setTitle] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [medicines, setMedicines] = useState('');
  const [notes, setNotes] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [error, setError] = useState('');

  const loadProfile = useCallback(async () => {
    try {
      const response = await getWithApiFallback('/api/user/profile', { useAuth: true });
      setProfile(response?.data || null);
    } catch (apiError) {
      console.log('Unable to load profile');
    }
  }, []);

  const loadRecords = useCallback(async () => {
    try {
      setLoading(true);
      const response = await getWithApiFallback('/api/records', { useAuth: true });
      setRecords(response?.data || []);
    } catch (apiError) {
      if (apiError?.response?.status === 401) {
        navigation.replace('Login');
        return;
      }
      console.log('Unable to load records');
    } finally {
      setLoading(false);
    }
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
      loadRecords();
    }, [loadProfile, loadRecords])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadProfile(), loadRecords()]);
    setRefreshing(false);
  };

  const filteredRecords = useMemo(() => {
    const recordType = RECORD_TYPES[activeTab];
    return records.filter(record => record.recordType === recordType);
  }, [activeTab, records]);

  const resetForm = () => {
    setTitle('');
    setDoctorName('');
    setDiagnosis('');
    setMedicines('');
    setNotes('');
    setVisitDate('');
    setError('');
  };

  const handleAddRecord = async () => {
    if (!title.trim()) {
      setError('Title is required');
      return;
    }

    try {
      setSaving(true);
      setError('');

      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('doctorName', doctorName.trim());
      formData.append('diagnosis', diagnosis.trim());
      formData.append('medicines', medicines.trim());
      formData.append('notes', notes.trim());
      formData.append('recordType', RECORD_TYPES[activeTab]);
      formData.append('visitDate', visitDate.trim() || new Date().toISOString());

      console.log('Sending record data:', {
        title: title.trim(),
        doctorName: doctorName.trim(),
        recordType: RECORD_TYPES[activeTab],
      });

      await postWithApiFallback('/api/records', formData, {
        useAuth: true,
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      resetForm();
      setModalVisible(false);
      await loadRecords();
      Alert.alert('Success', 'Record added successfully');
    } catch (apiError) {
      console.error('Error adding record:', apiError);
      console.error('Error response:', apiError?.response?.data);
      console.error('Error message:', apiError?.message);
      const errorMsg = apiError?.response?.data?.message || apiError?.message || 'Failed to add record';
      setError(errorMsg);
      Alert.alert('Error', errorMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRecord = async recordId => {
    Alert.alert('Delete Record', 'Are you sure you want to delete this record?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteWithApiFallback(`/api/records/${recordId}`, { useAuth: true });
            await loadRecords();
            Alert.alert('Success', 'Record deleted successfully');
          } catch (apiError) {
            Alert.alert('Error', apiError?.response?.data?.message || 'Failed to delete record');
          }
        },
      },
    ]);
  };

  const renderRecord = ({ item }) => (
    <View style={styles.recordCard}>
      <View style={styles.recordHeader}>
        <View style={styles.recordHeaderLeft}>
          <View style={styles.doctorIconBg}>
            <Ionicons name="medical" size={18} color="#1B86D4" />
          </View>
          <View style={styles.recordHeaderInfo}>
            <Text style={styles.recordTitle}>{item.title}</Text>
            {item.doctorName ? (
              <Text style={styles.recordDoctor}>{item.doctorName}</Text>
            ) : null}
            {item.specialization ? (
              <Text style={styles.recordSpecialization}>{item.specialization}</Text>
            ) : null}
          </View>
        </View>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteRecord(item._id)}
        >
          <Ionicons name="trash-outline" size={18} color="#DC2626" />
        </TouchableOpacity>
      </View>

      {item.diagnosis ? (
        <View style={styles.recordSection}>
          <Text style={styles.recordLabel}>Diagnosis:</Text>
          <Text style={styles.recordText}>{item.diagnosis}</Text>
        </View>
      ) : null}

      {item.medicines ? (
        <View style={styles.recordSection}>
          <Text style={styles.recordLabel}>Medicines:</Text>
          <Text style={styles.recordText}>{item.medicines}</Text>
        </View>
      ) : null}

      {item.notes ? (
        <View style={styles.recordSection}>
          <Text style={styles.recordLabel}>Notes:</Text>
          <Text style={styles.recordText}>{item.notes}</Text>
        </View>
      ) : null}

      <View style={styles.recordFooter}>
        <View style={styles.recordDate}>
          <Ionicons name="calendar-outline" size={13} color="#6B7F95" />
          <Text style={styles.recordDateText}>
            {new Date(item.visitDate || item.createdAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </Text>
        </View>
        <View style={styles.recordActions}>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="eye-outline" size={16} color="#1B86D4" />
            <Text style={styles.actionButtonText}>View</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="download-outline" size={16} color="#1B86D4" />
            <Text style={styles.actionButtonText}>PDF</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconBg}>
        <Ionicons name="document-text-outline" size={48} color="#1B86D4" />
      </View>
      <Text style={styles.emptyTitle}>No medical records yet</Text>
      <Text style={styles.emptySubtitle}>
        Add your {activeTab.toLowerCase()} by tapping the + button
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {loading && !profile ? (
        <ScreenLoader title="Loading Records" subtitle="Preparing your medical records..." />
      ) : (
        <>
          <LinearGradient colors={['#1B86D4', '#0D5BA8']} style={styles.header}>
            <View style={styles.headerTop}>
              <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                <Ionicons name="arrow-back" color="#fff" size={20} />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>My Records</Text>
              <View style={styles.headerSpacer} />
            </View>

            {profile ? (
              <View style={styles.profileSummary}>
                <Image
                  source={{
                    uri:
                      profile.profileImage ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(
                        profile.name || 'User'
                      )}&background=fff&color=1B86D4`,
                  }}
                  style={styles.avatar}
                />
                <View style={styles.profileInfo}>
                  <Text style={styles.profileName}>{profile.name || 'User'}</Text>
                  <View style={styles.profileMeta}>
                    {profile.age ? (
                      <View style={styles.profileMetaItem}>
                        <Ionicons name="calendar-outline" size={13} color="rgba(255,255,255,0.8)" />
                        <Text style={styles.profileMetaText}>{profile.age} years</Text>
                      </View>
                    ) : null}
                    {profile.bloodGroup ? (
                      <View style={styles.profileMetaItem}>
                        <Ionicons name="water-outline" size={13} color="rgba(255,255,255,0.8)" />
                        <Text style={styles.profileMetaText}>{profile.bloodGroup}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => navigation.navigate('Profile')}
                >
                  <Ionicons name="create-outline" size={16} color="#1B86D4" />
                </TouchableOpacity>
              </View>
            ) : null}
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
            data={filteredRecords}
            keyExtractor={item => item._id}
            renderItem={renderRecord}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#1B86D4" />
            }
            ListEmptyComponent={renderEmptyState}
          />

          <TouchableOpacity
            style={styles.fabButton}
            onPress={() => {
              resetForm();
              setModalVisible(true);
            }}
          >
            <LinearGradient colors={['#1B86D4', '#0D5BA8']} style={styles.fabGradient}>
              <Ionicons name="add" size={28} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>

          <Modal
            visible={modalVisible}
            animationType="slide"
            transparent={true}
            onRequestClose={() => setModalVisible(false)}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Add New Record</Text>
                  <TouchableOpacity onPress={() => setModalVisible(false)}>
                    <Ionicons name="close" size={24} color="#1B2B3F" />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
                  <Text style={styles.formLabel}>Title *</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g., Regular Checkup"
                    placeholderTextColor="#9AA2C5"
                    value={title}
                    onChangeText={setTitle}
                  />

                  <Text style={styles.formLabel}>Doctor Name</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g., Dr. Smith"
                    placeholderTextColor="#9AA2C5"
                    value={doctorName}
                    onChangeText={setDoctorName}
                  />

                  <Text style={styles.formLabel}>Diagnosis</Text>
                  <TextInput
                    style={[styles.formInput, styles.formTextArea]}
                    placeholder="Enter diagnosis details..."
                    placeholderTextColor="#9AA2C5"
                    value={diagnosis}
                    onChangeText={setDiagnosis}
                    multiline
                    numberOfLines={3}
                  />

                  <Text style={styles.formLabel}>Medicines</Text>
                  <TextInput
                    style={[styles.formInput, styles.formTextArea]}
                    placeholder="List medicines (one per line)"
                    placeholderTextColor="#9AA2C5"
                    value={medicines}
                    onChangeText={setMedicines}
                    multiline
                    numberOfLines={3}
                  />

                  <Text style={styles.formLabel}>Notes</Text>
                  <TextInput
                    style={[styles.formInput, styles.formTextArea]}
                    placeholder="Additional notes..."
                    placeholderTextColor="#9AA2C5"
                    value={notes}
                    onChangeText={setNotes}
                    multiline
                    numberOfLines={3}
                  />

                  <Text style={styles.formLabel}>Visit Date (YYYY-MM-DD)</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g., 2026-02-24"
                    placeholderTextColor="#9AA2C5"
                    value={visitDate}
                    onChangeText={setVisitDate}
                  />

                  {error ? <Text style={styles.errorText}>{error}</Text> : null}

                  <TouchableOpacity
                    style={[styles.saveButton, saving && styles.saveButtonDisabled]}
                    onPress={handleAddRecord}
                    disabled={saving}
                  >
                    {saving ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.saveButtonText}>Save Record</Text>
                    )}
                  </TouchableOpacity>
                </ScrollView>
              </View>
            </View>
          </Modal>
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
    paddingTop: 54,
    paddingBottom: 20,
    paddingHorizontal: 16,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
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
  headerSpacer: {
    width: 38,
  },
  profileSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: theme.radius.lg,
    padding: 12,
    gap: 12,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#fff',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  profileMeta: {
    flexDirection: 'row',
    gap: 12,
  },
  profileMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  profileMetaText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    fontWeight: '600',
  },
  editButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
    gap: 6,
  },
  tabButton: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: '#fff',
    height: 36,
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
    fontSize: 11,
  },
  tabTextActive: {
    color: '#fff',
  },
  listContent: {
    padding: 16,
    paddingBottom: 90,
  },
  recordCard: {
    backgroundColor: '#fff',
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
    marginBottom: 12,
  },
  recordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  recordHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    gap: 10,
  },
  doctorIconBg: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E8F4F8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordHeaderInfo: {
    flex: 1,
  },
  recordTitle: {
    color: theme.colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 2,
  },
  recordDoctor: {
    color: '#1B86D4',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  recordSpecialization: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordSection: {
    marginBottom: 8,
  },
  recordLabel: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 3,
  },
  recordText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  recordFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  recordDate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  recordDateText: {
    color: '#6B7F95',
    fontSize: 12,
    fontWeight: '600',
  },
  recordActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#E8F4F8',
  },
  actionButtonText: {
    color: '#1B86D4',
    fontSize: 11,
    fontWeight: '800',
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyIconBg: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#E8F4F8',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptySubtitle: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  fabButton: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#1B86D4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  fabGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalTitle: {
    color: theme.colors.textPrimary,
    fontSize: 20,
    fontWeight: '900',
  },
  modalForm: {
    padding: 20,
  },
  formLabel: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 6,
    marginTop: 8,
  },
  formInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: '#F8F9FF',
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  formTextArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 10,
  },
  saveButton: {
    marginTop: 20,
    marginBottom: 10,
    height: 50,
    borderRadius: theme.radius.lg,
    backgroundColor: '#1B86D4',
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});

export default MedicalRecordsScreen;
