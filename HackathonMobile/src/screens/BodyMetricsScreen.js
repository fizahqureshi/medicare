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
import { getWithApiFallback, postWithApiFallback } from '../config/httpClient';
import ScreenLoader from '../components/ScreenLoader';

function BodyMetricsScreen({ navigation }) {
  const [latestMetrics, setLatestMetrics] = useState(null);
  const [metricsHistory, setMetricsHistory] = useState([]);
  const [weightProgress, setWeightProgress] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [formData, setFormData] = useState({
    weight: '',
    height: '',
    waist: '',
    chest: '',
    hips: '',
    notes: '',
  });

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const sanitizeNumberInput = (value) => {
    return value.replace(/[^0-9.]/g, '');
  };

  const toOptionalNumber = (value) => {
    if (value === null || value === undefined) {
      return null;
    }

    const trimmedValue = String(value).trim();
    if (!trimmedValue) {
      return null;
    }

    const parsedValue = Number(trimmedValue);
    return Number.isFinite(parsedValue) ? parsedValue : null;
  };

  const loadMetrics = useCallback(async () => {
    try {
      const [latestRes, historyRes, progressRes] = await Promise.allSettled([
        getWithApiFallback('/api/body-metrics/latest', { useAuth: true }),
        getWithApiFallback('/api/body-metrics/history?limit=10', { useAuth: true }),
        getWithApiFallback('/api/body-metrics/progress?days=30', { useAuth: true }),
      ]);

      const rejectedResults = [latestRes, historyRes, progressRes].filter(
        (result) => result.status === 'rejected'
      );
      const hasUnauthorized = rejectedResults.some(
        (result) => result.reason?.response?.status === 401
      );

      if (hasUnauthorized) {
        navigation.replace('Login');
        return;
      }

      let historyFallback = [];

      if (latestRes.status === 'fulfilled') {
        const latestPayload = latestRes.value?.data;
        setLatestMetrics(latestPayload?.data || latestPayload || null);
      } else {
        setLatestMetrics(null);
      }

      if (historyRes.status === 'fulfilled') {
        const historyPayload = historyRes.value?.data;
        const parsedHistory = Array.isArray(historyPayload)
          ? historyPayload
          : Array.isArray(historyPayload?.data)
            ? historyPayload.data
            : [];
        historyFallback = parsedHistory;
        setMetricsHistory(parsedHistory);
      } else {
        setMetricsHistory([]);
      }

      if (latestRes.status === 'rejected' && historyFallback.length > 0) {
        setLatestMetrics(historyFallback[0]);
      }

      if (progressRes.status === 'fulfilled') {
        const progressPayload = progressRes.value?.data;
        setWeightProgress(progressPayload?.data || progressPayload || null);
      } else {
        setWeightProgress(null);
      }
    } catch (apiError) {
      const status = apiError?.response?.status;
      if (status === 401) {
        navigation.replace('Login');
        return;
      }
      console.log('Error loading metrics');
    } finally {
      setInitialLoading(false);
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
    const parsedWeight = Number(formData.weight);

    if (!formData.weight || !Number.isFinite(parsedWeight)) {
      Alert.alert('Error', 'Please enter a valid weight');
      return false;
    }

    if (parsedWeight <= 0 || parsedWeight > 300) {
      Alert.alert('Error', 'Weight should be between 0-300 kg');
      return false;
    }
    return true;
  };

  const handleAddMetrics = async () => {
    if (!validateForm()) return;

    try {
      const payload = {
        weight: Number(formData.weight),
        height: toOptionalNumber(formData.height),
        waist: toOptionalNumber(formData.waist),
        chest: toOptionalNumber(formData.chest),
        hips: toOptionalNumber(formData.hips),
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
      const backendMessage = apiError?.response?.data?.message;
      const backendError = apiError?.response?.data?.error;
      const fallbackMessage = apiError?.message || 'Unable to save metrics';
      Alert.alert('Error', backendMessage || backendError || fallbackMessage);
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

  const historyList = useMemo(() => {
    if (!Array.isArray(metricsHistory)) {
      return [];
    }

    const query = historySearch.trim().toLowerCase();
    if (!query) {
      return metricsHistory;
    }

    return metricsHistory.filter((metric) => {
      const dateText = metric?.recordDate
        ? new Date(metric.recordDate).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })
        : '';

      const searchableText = `${metric?.weight || ''} ${metric?.bmi || ''} ${metric?.notes || ''} ${dateText}`.toLowerCase();
      return searchableText.includes(query);
    });
  }, [historySearch, metricsHistory]);

  const progressDirection = useMemo(() => {
    const weightChange = Number(weightProgress?.weightChange || 0);

    if (weightChange > 0) {
      return { icon: 'trending-up', color: '#F59E0B', label: `+${weightChange.toFixed(1)} kg` };
    }
    if (weightChange < 0) {
      return { icon: 'trending-down', color: '#10B981', label: `${weightChange.toFixed(1)} kg` };
    }

    return { icon: 'remove', color: '#6B7F95', label: '0.0 kg' };
  }, [weightProgress]);

  const hasAnyMetrics = useMemo(() => {
    return Boolean(latestMetrics) || (Array.isArray(metricsHistory) && metricsHistory.length > 0);
  }, [latestMetrics, metricsHistory]);

  const displayMetrics = useMemo(() => {
    if (latestMetrics) {
      return latestMetrics;
    }

    if (Array.isArray(metricsHistory) && metricsHistory.length > 0) {
      return metricsHistory[0];
    }

    return null;
  }, [latestMetrics, metricsHistory]);

  if (initialLoading) {
    return <ScreenLoader title="Loading Metrics" subtitle="Preparing body metrics..." />;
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
          {hasAnyMetrics ? (
            <>
              <View style={styles.progressSummaryRow}>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryLabel}>Current</Text>
                  <Text style={styles.summaryValue}>{displayMetrics?.weight || '--'} kg</Text>
                </View>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryLabel}>BMI</Text>
                  <Text style={styles.summaryValue}>{displayMetrics?.bmi || '--'}</Text>
                </View>
                <View style={styles.summaryCardTrend}>
                  <View style={styles.trendRow}>
                    <Ionicons name={progressDirection.icon} size={16} color={progressDirection.color} />
                    <Text style={[styles.summaryTrendValue, { color: progressDirection.color }]}>
                      {progressDirection.label}
                    </Text>
                  </View>
                  <Text style={styles.summaryLabel}>30 days</Text>
                </View>
              </View>

              {/* Latest Metrics Card */}
              <View style={styles.latestCard}>
                <Text style={styles.sectionTitle}>Latest Recorded</Text>
                <View style={styles.metricsGrid}>
                  <View style={styles.metricBox}>
                    <Ionicons name="barbell" size={24} color="#1B86D4" />
                    <Text style={styles.metricValue}>{displayMetrics?.weight}</Text>
                    <Text style={styles.metricLabel}>Weight (kg)</Text>
                  </View>

                  {displayMetrics?.height && (
                    <View style={styles.metricBox}>
                      <Ionicons name="resize" size={24} color="#10B981" />
                      <Text style={styles.metricValue}>{displayMetrics.height}</Text>
                      <Text style={styles.metricLabel}>Height (cm)</Text>
                    </View>
                  )}

                  {displayMetrics?.bmi && (
                    <View style={getBMIBoxStyle(displayMetrics.bmi)}>
                      <Ionicons name="calculate" size={24} color={getBMICategory(displayMetrics.bmi).color} />
                      <Text style={styles.metricValue}>{displayMetrics.bmi}</Text>
                      <Text style={styles.metricLabel}>{getBMICategory(displayMetrics.bmi).category}</Text>
                    </View>
                  )}

                  {displayMetrics?.waist && (
                    <View style={styles.metricBox}>
                      <Ionicons name="ellipse" size={24} color="#F59E0B" />
                      <Text style={styles.metricValue}>{displayMetrics.waist}</Text>
                      <Text style={styles.metricLabel}>Waist (cm)</Text>
                    </View>
                  )}
                </View>

                {displayMetrics?.notes && (
                  <View style={styles.notesBox}>
                    <Ionicons name="document-text" size={16} color="#6B7F95" />
                    <Text style={styles.notesText}>{displayMetrics.notes}</Text>
                  </View>
                )}
              </View>

              {/* History */}
              {metricsHistory.length > 1 && (
                <View style={styles.section}>
                  <View style={styles.historyHeader}>
                    <Text style={styles.sectionTitle}>History</Text>
                    <View style={styles.historySearchBox}>
                      <Ionicons name="search" size={14} color="#6B7F95" />
                      <TextInput
                        style={styles.historySearchInput}
                        placeholder="Search history"
                        placeholderTextColor="#A0AEC0"
                        value={historySearch}
                        onChangeText={setHistorySearch}
                      />
                    </View>
                  </View>
                  {historyList.map((metric, index) => (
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
                        {metric.notes ? <Text style={styles.historyNote}>{metric.notes}</Text> : null}
                      </View>
                    </View>
                  ))}
                  {historyList.length === 0 && (
                    <View style={styles.noHistoryResult}>
                      <Text style={styles.noHistoryResultText}>No history entries match your search.</Text>
                    </View>
                  )}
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
                  onChangeText={(text) => setFormData({ ...formData, weight: sanitizeNumberInput(text) })}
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
                  onChangeText={(text) => setFormData({ ...formData, height: sanitizeNumberInput(text) })}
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
                  onChangeText={(text) => setFormData({ ...formData, waist: sanitizeNumberInput(text) })}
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
                  onChangeText={(text) => setFormData({ ...formData, chest: sanitizeNumberInput(text) })}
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
                  onChangeText={(text) => setFormData({ ...formData, hips: sanitizeNumberInput(text) })}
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
  progressSummaryRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8EEF5',
  },
  summaryCardTrend: {
    flex: 1.2,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8EEF5',
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7F95',
  },
  summaryValue: {
    marginTop: 2,
    fontSize: 16,
    fontWeight: '900',
    color: '#1B2B3F',
  },
  summaryTrendValue: {
    fontSize: 14,
    fontWeight: '900',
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
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 10,
  },
  historySearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8EEF5',
    borderRadius: 8,
    paddingHorizontal: 8,
    height: 34,
    minWidth: 140,
    gap: 4,
  },
  historySearchInput: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#1B2B3F',
    paddingVertical: 0,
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
    alignItems: 'flex-end',
  },
  historyValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1B2B3F',
    marginBottom: 2,
  },
  historyNote: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7F95',
    maxWidth: 180,
    textAlign: 'right',
  },
  noHistoryResult: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E8EEF5',
  },
  noHistoryResultText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7F95',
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
