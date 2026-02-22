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
import { getWithApiFallback, postWithApiFallback } from '../config/httpClient';

function BodyMetricsScreen({ navigation }) {
  const [latestMetrics, setLatestMetrics] = useState(null);
  const [metricsHistory, setMetricsHistory] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [formData, setFormData] = useState({
    weight: '',
    height: '',
    waist: '',
    chest: '',
    hips: '',
    notes: '',
  });

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const loadMetrics = useCallback(async () => {
    try {
      const [latestRes, historyRes] = await Promise.all([
        getWithApiFallback('/api/body-metrics/latest', { useAuth: true }),
        getWithApiFallback('/api/body-metrics/history?limit=10', { useAuth: true }),
      ]);
      
      setLatestMetrics(latestRes?.data || null);
      setMetricsHistory(historyRes?.data || []);
    } catch (apiError) {
      const status = apiError?.response?.status;
      if (status === 401) {
        navigation.replace('Login');
        return;
      }
      console.log('Error loading metrics');
    }
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      loadMetrics();
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }).start();
    }, [fadeAnim, loadMetrics])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMetrics();
    setRefreshing(false);
  };

  const validateForm = () => {
    if (!formData.weight || isNaN(formData.weight)) {
      Alert.alert('Error', 'Please enter a valid weight');
      return false;
    }
    const weight = parseFloat(formData.weight);
    if (weight <= 0 || weight > 300) {
      Alert.alert('Error', 'Weight should be between 0-300 kg');
      return false;
    }
    return true;
  };

  const handleAddMetrics = async () => {
    if (!validateForm()) return;

    try {
      const payload = {
        weight: parseFloat(formData.weight),
        height: formData.height ? parseFloat(formData.height) : null,
        waist: formData.waist ? parseFloat(formData.waist) : null,
        chest: formData.chest ? parseFloat(formData.chest) : null,
        hips: formData.hips ? parseFloat(formData.hips) : null,
        notes: formData.notes,
      };

      await postWithApiFallback('/api/body-metrics/add', payload, { useAuth: true });
      Alert.alert('Success', 'Body metrics recorded successfully');
      setModalVisible(false);
      setFormData({
        weight: '',
        height: '',
        waist: '',
        chest: '',
        hips: '',
        notes: '',
      });
      await loadMetrics();
    } catch (apiError) {
      Alert.alert('Error', apiError?.response?.data?.message || 'Unable to save metrics');
    }
  };

  const getBMICategory = (bmi) => {
    if (bmi < 18.5) return { category: 'Underweight', color: '#3B82F6' };
    if (bmi < 25) return { category: 'Normal', color: '#10B981' };
    if (bmi < 30) return { category: 'Overweight', color: '#F59E0B' };
    return { category: 'Obese', color: '#EF4444' };
  };

  const getBMIBoxStyle = (bmi) => {
    const categoryColor = getBMICategory(bmi).color;
    return {
      ...styles.metricBox,
      borderColor: categoryColor,
      borderLeftWidth: 4,
    };
  };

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
          <Text style={styles.headerTitle}>Body Metrics</Text>
          <TouchableOpacity onPress={() => setModalVisible(true)}>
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
          {latestMetrics ? (
            <>
              {/* Latest Metrics Card */}
              <View style={styles.latestCard}>
                <Text style={styles.sectionTitle}>Latest Recorded</Text>
                <View style={styles.metricsGrid}>
                  <View style={styles.metricBox}>
                    <Ionicons name="barbell" size={24} color="#1B86D4" />
                    <Text style={styles.metricValue}>{latestMetrics.weight}</Text>
                    <Text style={styles.metricLabel}>Weight (kg)</Text>
                  </View>

                  {latestMetrics.height && (
                    <View style={styles.metricBox}>
                      <Ionicons name="resize" size={24} color="#10B981" />
                      <Text style={styles.metricValue}>{latestMetrics.height}</Text>
                      <Text style={styles.metricLabel}>Height (cm)</Text>
                    </View>
                  )}

                  {latestMetrics.bmi && (
                    <View style={getBMIBoxStyle(latestMetrics.bmi)}>
                      <Ionicons name="calculate" size={24} color={getBMICategory(latestMetrics.bmi).color} />
                      <Text style={styles.metricValue}>{latestMetrics.bmi}</Text>
                      <Text style={styles.metricLabel}>{getBMICategory(latestMetrics.bmi).category}</Text>
                    </View>
                  )}

                  {latestMetrics.waist && (
                    <View style={styles.metricBox}>
                      <Ionicons name="ellipse" size={24} color="#F59E0B" />
                      <Text style={styles.metricValue}>{latestMetrics.waist}</Text>
                      <Text style={styles.metricLabel}>Waist (cm)</Text>
                    </View>
                  )}
                </View>

                {latestMetrics.notes && (
                  <View style={styles.notesBox}>
                    <Ionicons name="document-text" size={16} color="#6B7F95" />
                    <Text style={styles.notesText}>{latestMetrics.notes}</Text>
                  </View>
                )}
              </View>

              {/* History */}
              {metricsHistory.length > 1 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>History</Text>
                  {metricsHistory.map((metric, index) => (
                    <View key={index} style={styles.historyCard}>
                      <View style={styles.historyDate}>
                        <Ionicons name="calendar" size={16} color="#1B86D4" />
                        <Text style={styles.historyDateText}>
                          {new Date(metric.recordDate).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: '2-digit',
                          })}
                        </Text>
                      </View>
                      <View style={styles.historyValues}>
                        <Text style={styles.historyValue}>⚖️ {metric.weight} kg</Text>
                        {metric.bmi && <Text style={styles.historyValue}>📊 BMI: {metric.bmi}</Text>}
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </>
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="barbell" size={64} color="#CBD5E1" />
              <Text style={styles.emptyStateText}>No body metrics recorded</Text>
              <Text style={styles.emptyStateDescription}>
                Start tracking your weight and measurements
              </Text>
            </View>
          )}
        </ScrollView>
      </Animated.View>

      {/* Add Metrics Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Record Body Metrics</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#1B2B3F" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.formScroll}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Weight (kg) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., 75.5"
                  placeholderTextColor="#A0AEC0"
                  value={formData.weight}
                  onChangeText={(text) => setFormData({ ...formData, weight: text })}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Height (cm)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., 175"
                  placeholderTextColor="#A0AEC0"
                  value={formData.height}
                  onChangeText={(text) => setFormData({ ...formData, height: text })}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Waist (cm)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., 85"
                  placeholderTextColor="#A0AEC0"
                  value={formData.waist}
                  onChangeText={(text) => setFormData({ ...formData, waist: text })}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Chest (cm)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., 100"
                  placeholderTextColor="#A0AEC0"
                  value={formData.chest}
                  onChangeText={(text) => setFormData({ ...formData, chest: text })}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Hips (cm)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., 95"
                  placeholderTextColor="#A0AEC0"
                  value={formData.hips}
                  onChangeText={(text) => setFormData({ ...formData, hips: text })}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Notes</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="e.g., After gym session"
                  placeholderTextColor="#A0AEC0"
                  value={formData.notes}
                  onChangeText={(text) => setFormData({ ...formData, notes: text })}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleAddMetrics}
              >
                <LinearGradient
                  colors={['#1B86D4', '#0D5BA8']}
                  style={styles.saveButtonGradient}
                >
                  <Text style={styles.saveButtonText}>Save Metrics</Text>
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
  latestCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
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
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  metricBox: {
    width: '48%',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: '#1B86D4',
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1B2B3F',
    marginVertical: 6,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7F95',
    textAlign: 'center',
  },
  notesBox: {
    backgroundColor: '#FFF9E6',
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    gap: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
  },
  notesText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7F95',
    flex: 1,
  },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  historyDate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  historyDateText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1B86D4',
  },
  historyValues: {
    flexDirection: 'row',
    gap: 12,
  },
  historyValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1B2B3F',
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
  textArea: {
    textAlignVertical: 'top',
    paddingTop: 12,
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

export default BodyMetricsScreen;
