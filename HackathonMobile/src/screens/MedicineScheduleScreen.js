import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Animated,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { getWithApiFallback, postWithApiFallback, putWithApiFallback, deleteWithApiFallback } from '../config/httpClient';
import ScreenLoader from '../components/ScreenLoader';

function MedicineScheduleScreen({ navigation }) {
  const [medicines, setMedicines] = useState([]);
  const [todaysMedicines, setTodaysMedicines] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingMedicineId, setEditingMedicineId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [listFilter, setListFilter] = useState('all');
  const [formData, setFormData] = useState({
    medicineName: '',
    dosage: '',
    frequency: 'Once Daily',
    times: [],
    reason: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
  });
  const [selectedTimes, setSelectedTimes] = useState([]);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const loadMedicines = useCallback(async () => {
    try {
      const response = await getWithApiFallback('/api/medicines', { useAuth: true });
      const payload = response?.data;
      const parsedMedicines = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
          ? payload.data
          : [];
      setMedicines(parsedMedicines);
    } catch (apiError) {
      const status = apiError?.response?.status;
      if (status === 401) {
        navigation.replace('Login');
        return;
      }
      Alert.alert('Error', 'Unable to load medicines');
    }
  }, [navigation]);

  const loadTodaysMedicines = useCallback(async () => {
    try {
      const response = await getWithApiFallback('/api/medicines/today', { useAuth: true });
      const payload = response?.data;
      const parsedMedicines = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
          ? payload.data
          : [];
      setTodaysMedicines(parsedMedicines);
    } catch (apiError) {
      console.log('Could not load today medicines');
    }
  }, []);

  const loadScheduleData = useCallback(async () => {
    await Promise.allSettled([loadMedicines(), loadTodaysMedicines()]);
    setInitialLoading(false);
  }, [loadMedicines, loadTodaysMedicines]);

  useFocusEffect(
    useCallback(() => {
      loadScheduleData();
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }).start();
    }, [fadeAnim, loadScheduleData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.allSettled([loadMedicines(), loadTodaysMedicines()]);
    setRefreshing(false);
  };

  const openAddModal = () => {
    setEditingMedicineId(null);
    setFormData({
      medicineName: '',
      dosage: '',
      frequency: 'Once Daily',
      times: [],
      reason: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
    });
    setSelectedTimes([]);
    setModalVisible(true);
  };

  const openEditModal = (medicine) => {
    setEditingMedicineId(medicine._id);
    setFormData({
      medicineName: medicine.medicineName || '',
      dosage: medicine.dosage || '',
      frequency: medicine.frequency || 'Once Daily',
      times: Array.isArray(medicine.times) ? medicine.times : [],
      reason: medicine.reason || '',
      startDate: medicine.startDate
        ? new Date(medicine.startDate).toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0],
      endDate: medicine.endDate ? new Date(medicine.endDate).toISOString().split('T')[0] : '',
    });
    setSelectedTimes(Array.isArray(medicine.times) ? medicine.times : []);
    setModalVisible(true);
  };

  const validateForm = () => {
    if (!formData.medicineName.trim()) {
      Alert.alert('Error', 'Please enter medicine name');
      return false;
    }
    if (!formData.dosage.trim()) {
      Alert.alert('Error', 'Please enter dosage');
      return false;
    }
    if (selectedTimes.length === 0) {
      Alert.alert('Error', 'Please select at least one time');
      return false;
    }
    return true;
  };

  const handleSaveMedicine = async () => {
    if (!validateForm()) return;

    try {
      const payload = {
        ...formData,
        times: selectedTimes,
      };

      if (editingMedicineId) {
        await putWithApiFallback(`/api/medicines/${editingMedicineId}`, payload, {
          useAuth: true,
        });
        Alert.alert('Success', 'Medicine updated successfully');
      } else {
        await postWithApiFallback('/api/medicines/add', payload, {
          useAuth: true,
        });
        Alert.alert('Success', 'Medicine added successfully');
      }
      setModalVisible(false);
      setEditingMedicineId(null);
      await loadMedicines();
      await loadTodaysMedicines();
    } catch (apiError) {
      Alert.alert('Error', apiError?.response?.data?.message || 'Unable to save medicine');
    }
  };

  const handleMarkTaken = async (medicineId) => {
    try {
      await putWithApiFallback(
        `/api/medicines/${medicineId}/taken`,
        { date: new Date().toISOString() },
        { useAuth: true }
      );
      Alert.alert('Success', 'Medicine marked as taken');
      await loadTodaysMedicines();
    } catch (apiError) {
      Alert.alert('Error', 'Unable to mark medicine');
    }
  };

  const handleMarkSkipped = async (medicineId) => {
    try {
      await putWithApiFallback(
        `/api/medicines/${medicineId}/skipped`,
        { date: new Date().toISOString() },
        { useAuth: true }
      );
      Alert.alert('Updated', 'Medicine marked as skipped');
      await loadTodaysMedicines();
    } catch (apiError) {
      Alert.alert('Error', 'Unable to mark medicine as skipped');
    }
  };

  const handleDeleteMedicine = (medicineId) => {
    Alert.alert(
      'Delete Medicine',
      'Are you sure you want to delete this medicine?',
      [
        { text: 'Cancel', onPress: () => {} },
        {
          text: 'Delete',
          onPress: async () => {
            try {
              await deleteWithApiFallback(`/api/medicines/${medicineId}`, {
                useAuth: true,
              });
              Alert.alert('Success', 'Medicine deleted successfully');
              await loadMedicines();
              await loadTodaysMedicines();
            } catch (apiError) {
              Alert.alert('Error', 'Unable to delete medicine');
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  const frequencyOptions = ['Once Daily', 'Twice Daily', 'Thrice Daily', 'Four Times Daily', 'As Needed'];
  const timeOptions = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'];

  const medicineStats = useMemo(() => {
    const source = Array.isArray(medicines) ? medicines : [];
    const total = source.length;
    const active = source.filter((medicine) => medicine?.isActive !== false).length;
    const dueToday = Array.isArray(todaysMedicines) ? todaysMedicines.length : 0;
    return { total, active, dueToday };
  }, [medicines, todaysMedicines]);

  const filteredMedicines = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const source = Array.isArray(medicines) ? medicines : [];

    return source.filter((medicine) => {
      if (listFilter === 'active' && medicine?.isActive === false) {
        return false;
      }

      if (listFilter === 'inactive' && medicine?.isActive !== false) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      const combined = `${medicine?.medicineName || ''} ${medicine?.dosage || ''} ${
        medicine?.reason || ''
      } ${medicine?.frequency || ''}`.toLowerCase();

      return combined.includes(normalizedQuery);
    });
  }, [listFilter, medicines, searchQuery]);

  if (initialLoading) {
    return <ScreenLoader title="Loading Medicines" subtitle="Fetching your medicine schedule..." />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#1B86D4', '#0D5BA8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={28} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Medicine Schedule</Text>
          <TouchableOpacity onPress={openAddModal}>
            <Ionicons name="add-circle" size={28} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#1B86D4"
            />
          }
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{medicineStats.total}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{medicineStats.active}</Text>
              <Text style={styles.statLabel}>Active</Text>
            </View>
            <View style={styles.statCardDue}>
              <Text style={styles.statValueDue}>{medicineStats.dueToday}</Text>
              <Text style={styles.statLabelDue}>Today</Text>
            </View>
          </View>

          <View style={styles.toolsPanel}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color="#6B7F95" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search medicine..."
                placeholderTextColor="#A0AEC0"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            <View style={styles.filterRow}>
              <TouchableOpacity
                style={[styles.smallFilterBtn, listFilter === 'all' && styles.smallFilterBtnActive]}
                onPress={() => setListFilter('all')}
              >
                <Text style={[styles.smallFilterText, listFilter === 'all' && styles.smallFilterTextActive]}>
                  All
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.smallFilterBtn, listFilter === 'active' && styles.smallFilterBtnActive]}
                onPress={() => setListFilter('active')}
              >
                <Text style={[styles.smallFilterText, listFilter === 'active' && styles.smallFilterTextActive]}>
                  Active
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.smallFilterBtn, listFilter === 'inactive' && styles.smallFilterBtnActive]}
                onPress={() => setListFilter('inactive')}
              >
                <Text style={[styles.smallFilterText, listFilter === 'inactive' && styles.smallFilterTextActive]}>
                  Inactive
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Today's Medicines */}
          {todaysMedicines.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>🕐 Today's Medicines</Text>
              {todaysMedicines.map((medicine) => (
                <View key={medicine._id} style={styles.medicineCard}>
                  <View style={styles.medicineHeader}>
                    <View style={styles.medicineIcon}>
                      <Ionicons name="medical" size={28} color="#1B86D4" />
                    </View>
                    <View style={styles.medicineInfo}>
                      <Text style={styles.medicineName}>{medicine.medicineName}</Text>
                      <Text style={styles.medicineSubtitle}>{medicine.dosage}</Text>
                    </View>
                  </View>

                  <View style={styles.medicineDetails}>
                    <View style={styles.detailRow}>
                      <Ionicons name="time-outline" size={16} color="#6B7F95" />
                      <Text style={styles.detailText}>{medicine.times.join(', ')}</Text>
                    </View>
                  </View>

                  <View style={styles.todayActionsRow}>
                    <TouchableOpacity
                      style={styles.takenButton}
                      onPress={() => handleMarkTaken(medicine._id)}
                    >
                      <Ionicons name="checkmark-circle" size={18} color="#10B981" />
                      <Text style={styles.takenButtonText}>Taken</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.skipButton}
                      onPress={() => handleMarkSkipped(medicine._id)}
                    >
                      <Ionicons name="play-skip-forward" size={18} color="#D97706" />
                      <Text style={styles.skipButtonText}>Skip</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* All Medicines */}
          {filteredMedicines.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>💊 All Medicines</Text>
              {filteredMedicines.map((medicine) => (
                <View key={medicine._id} style={styles.medicineListCard}>
                  <View style={styles.listCardHeader}>
                    <View>
                      <Text style={styles.listMedicineName}>{medicine.medicineName}</Text>
                      <Text style={styles.listMedicineSubtitle}>
                        {medicine.dosage} • {medicine.frequency}
                      </Text>
                      <Text style={styles.listStatusText}>
                        {medicine.isActive === false ? 'Inactive' : 'Active'}
                      </Text>
                    </View>
                    <View style={styles.medicineActions}>
                      <TouchableOpacity onPress={() => openEditModal(medicine)}>
                        <Ionicons name="pencil" size={20} color="#1B86D4" />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => handleDeleteMedicine(medicine._id)}>
                        <Ionicons name="trash" size={20} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  </View>
                  {medicine.reason && (
                    <Text style={styles.medicineReason}>For: {medicine.reason}</Text>
                  )}
                </View>
              ))}
            </View>
          )}

          {filteredMedicines.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="medical" size={64} color="#CBD5E1" />
              <Text style={styles.emptyStateText}>
                {medicines.length === 0 ? 'No medicines added' : 'No medicines found'}
              </Text>
              <Text style={styles.emptyStateDescription}>
                {medicines.length === 0
                  ? 'Add your medicines to get reminders'
                  : 'Try changing search or filter'}
              </Text>
            </View>
          )}
        </ScrollView>
      </Animated.View>

      {/* Add Medicine Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingMedicineId ? 'Edit Medicine' : 'Add Medicine'}</Text>
              <TouchableOpacity
                onPress={() => {
                  setModalVisible(false);
                  setEditingMedicineId(null);
                }}
              >
                <Ionicons name="close" size={24} color="#1B2B3F" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.formScroll}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Medicine Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., Aspirin"
                  placeholderTextColor="#A0AEC0"
                  value={formData.medicineName}
                  onChangeText={(text) => setFormData({ ...formData, medicineName: text })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Dosage *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., 1 tablet, 2 spoons"
                  placeholderTextColor="#A0AEC0"
                  value={formData.dosage}
                  onChangeText={(text) => setFormData({ ...formData, dosage: text })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Frequency</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.frequencyScroll}>
                  {frequencyOptions.map((option) => (
                    <TouchableOpacity
                      key={option}
                      style={[
                        styles.frequencyOption,
                        formData.frequency === option && styles.frequencyOptionSelected,
                      ]}
                      onPress={() => setFormData({ ...formData, frequency: option })}
                    >
                      <Text
                        style={[
                          styles.frequencyOptionText,
                          formData.frequency === option && styles.frequencyOptionTextSelected,
                        ]}
                      >
                        {option}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Times to Take *</Text>
                <View style={styles.timesGrid}>
                  {timeOptions.map((time) => (
                    <TouchableOpacity
                      key={time}
                      style={[
                        styles.timeOption,
                        selectedTimes.includes(time) && styles.timeOptionSelected,
                      ]}
                      onPress={() => {
                        if (selectedTimes.includes(time)) {
                          setSelectedTimes(selectedTimes.filter((t) => t !== time));
                        } else {
                          setSelectedTimes([...selectedTimes, time]);
                        }
                      }}
                    >
                      <Text
                        style={[
                          styles.timeOptionText,
                          selectedTimes.includes(time) && styles.timeOptionTextSelected,
                        ]}
                      >
                        {time}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Reason (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., For headache relief"
                  placeholderTextColor="#A0AEC0"
                  value={formData.reason}
                  onChangeText={(text) => setFormData({ ...formData, reason: text })}
                />
              </View>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveMedicine}
              >
                <LinearGradient
                  colors={['#1B86D4', '#0D5BA8']}
                  style={styles.saveButtonGradient}
                >
                  <Text style={styles.saveButtonText}>
                    {editingMedicineId ? 'Update Medicine' : 'Add Medicine'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4F8',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 24,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8EEF5',
  },
  statCardDue: {
    flex: 1,
    backgroundColor: '#EEF1FF',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1B2B3F',
  },
  statLabel: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7F95',
  },
  statValueDue: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1B86D4',
  },
  statLabelDue: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '700',
    color: '#1B86D4',
  },
  toolsPanel: {
    marginBottom: 16,
    gap: 10,
  },
  searchBox: {
    height: 42,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#1B2B3F',
    paddingVertical: 0,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  smallFilterBtn: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    paddingVertical: 8,
  },
  smallFilterBtnActive: {
    borderColor: '#1B86D4',
    backgroundColor: '#EEF1FF',
  },
  smallFilterText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7F95',
  },
  smallFilterTextActive: {
    color: '#1B86D4',
    fontWeight: '900',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 12,
    letterSpacing: 0.4,
  },
  medicineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  medicineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  medicineIcon: {
    marginRight: 12,
  },
  medicineInfo: {
    flex: 1,
  },
  medicineName: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 4,
  },
  medicineSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7F95',
  },
  medicineDetails: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1B2B3F',
  },
  takenButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8F5E9',
    borderRadius: 10,
    paddingVertical: 10,
    gap: 8,
  },
  takenButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#10B981',
  },
  todayActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  skipButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF3C7',
    borderRadius: 10,
    paddingVertical: 10,
    gap: 8,
  },
  skipButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#B45309',
  },
  medicineListCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  listCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  listMedicineName: {
    fontSize: 15,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 4,
  },
  listMedicineSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7F95',
  },
  listStatusText: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: '800',
    color: '#1B86D4',
  },
  medicineReason: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7F95',
    fontStyle: 'italic',
  },
  medicineActions: {
    flexDirection: 'row',
    gap: 10,
  },
  emptyState: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1B2B3F',
    marginTop: 20,
  },
  emptyStateDescription: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7F95',
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E8EEF5',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1B2B3F',
  },
  formScroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontWeight: '600',
    color: '#1B2B3F',
    backgroundColor: '#F8FAFC',
  },
  frequencyScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  frequencyOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F0F4F8',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginRight: 8,
    marginBottom: 10,
  },
  frequencyOptionSelected: {
    backgroundColor: '#1B86D4',
    borderColor: '#1B86D4',
  },
  frequencyOptionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7F95',
  },
  frequencyOptionTextSelected: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  timesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeOption: {
    flex: 1,
    minWidth: '22%',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  timeOptionSelected: {
    backgroundColor: '#EEF1FF',
    borderColor: '#1B86D4',
  },
  timeOptionText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#6B7F95',
  },
  timeOptionTextSelected: {
    color: '#1B86D4',
    fontWeight: '900',
  },
  saveButton: {
    marginBottom: 30,
    marginTop: 10,
    borderRadius: 12,
    overflow: 'hidden',
  },
  saveButtonGradient: {
    paddingVertical: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
});

export default MedicineScheduleScreen;
