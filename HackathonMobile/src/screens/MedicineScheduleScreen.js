import React, { useCallback, useRef, useState } from 'react';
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

function MedicineScheduleScreen({ navigation }) {
  const [medicines, setMedicines] = useState([]);
  const [todaysMedicines, setTodaysMedicines] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingMedicineId, setEditingMedicineId] = useState(null);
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
      setMedicines(response?.data || []);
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
      setTodaysMedicines(response?.data || []);
    } catch (apiError) {
      console.log('Could not load today medicines');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadMedicines();
      loadTodaysMedicines();
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }).start();
    }, [fadeAnim, loadMedicines, loadTodaysMedicines])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMedicines();
    await loadTodaysMedicines();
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

                  <TouchableOpacity
                    style={styles.takenButton}
                    onPress={() => handleMarkTaken(medicine._id)}
                  >
                    <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                    <Text style={styles.takenButtonText}>Mark as Taken</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {/* All Medicines */}
          {medicines.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>💊 All Medicines</Text>
              {medicines.map((medicine) => (
                <View key={medicine._id} style={styles.medicineListCard}>
                  <View style={styles.listCardHeader}>
                    <View>
                      <Text style={styles.listMedicineName}>{medicine.medicineName}</Text>
                      <Text style={styles.listMedicineSubtitle}>
                        {medicine.dosage} • {medicine.frequency}
                      </Text>
                    </View>
                    <View style={styles.medicineActions}>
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

          {medicines.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="medical" size={64} color="#CBD5E1" />
              <Text style={styles.emptyStateText}>No medicines added</Text>
              <Text style={styles.emptyStateDescription}>
                Add your medicines to get reminders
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
              <Text style={styles.modalTitle}>Add Medicine</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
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
                  <Text style={styles.saveButtonText}>Add Medicine</Text>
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
