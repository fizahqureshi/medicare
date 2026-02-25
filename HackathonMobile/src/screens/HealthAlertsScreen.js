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

const ALERT_TYPES = [
  'HIGH_BLOOD_PRESSURE',
  'LOW_BLOOD_PRESSURE',
  'ABNORMAL_HEART_RATE',
  'HIGH_BLOOD_SUGAR',
  'LOW_BLOOD_SUGAR',
  'FEVER',
  'other',
];

const SEVERITY_LEVELS = ['Critical', 'High', 'Medium', 'Low'];

function HealthAlertsScreen({ navigation }) {
  const [allAlerts, setAllAlerts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [filterType, setFilterType] = useState('all'); // 'all', 'active', 'critical'
  const [searchQuery, setSearchQuery] = useState('');
  const [sortType, setSortType] = useState('newest'); // 'newest', 'severity'
  const [formData, setFormData] = useState({
    alertType: '',
    severity: '',
    description: '',
    measurementValue: '',
    normalRange: '',
  });

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const loadAllAlerts = useCallback(async () => {
    try {
      const response = await getWithApiFallback('/api/health-alerts', {
        useAuth: true,
      });
      const payload = response?.data;
      const parsedAlerts = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
          ? payload.data
          : [];
      setAllAlerts(parsedAlerts);
    } catch (apiError) {
      const status = apiError?.response?.status;
      if (status === 401) {
        navigation.replace('Login');
        return;
      }
      Alert.alert('Error', 'Unable to load health alerts');
    } finally {
      setInitialLoading(false);
    }
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      loadAllAlerts();
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }).start();
    }, [fadeAnim, loadAllAlerts])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAllAlerts();
    setRefreshing(false);
  };

  const validateForm = () => {
    if (!formData.alertType) {
      Alert.alert('Error', 'Please select alert type');
      return false;
    }
    if (!formData.severity) {
      Alert.alert('Error', 'Please select severity level');
      return false;
    }
    if (!formData.description.trim()) {
      Alert.alert('Error', 'Please enter alert description');
      return false;
    }
    return true;
  };

  const handleCreateAlert = async () => {
    if (!validateForm()) return;

    try {
      await postWithApiFallback('/api/health-alerts/create', formData, {
        useAuth: true,
      });
      Alert.alert('Success', 'Health alert created successfully');
      setCreateModalVisible(false);
      setFormData({
        alertType: '',
        severity: '',
        description: '',
        measurementValue: '',
        normalRange: '',
      });
      await loadAllAlerts();
    } catch (apiError) {
      Alert.alert('Error', apiError?.response?.data?.message || 'Unable to create alert');
    }
  };

  const handleResolveAlert = (alertId) => {
    Alert.alert(
      'Resolve Alert',
      'Mark this alert as resolved?',
      [
        { text: 'Cancel', onPress: () => {} },
        {
          text: 'Mark as Resolved',
          onPress: async () => {
            try {
              await putWithApiFallback(`/api/health-alerts/${alertId}/resolve`, {}, {
                useAuth: true,
              });
              Alert.alert('Success', 'Alert resolved successfully');
              await loadAllAlerts();
            } catch (apiError) {
              Alert.alert('Error', apiError?.response?.data?.message || 'Unable to resolve alert');
            }
          },
        },
      ]
    );
  };

  const handleDeleteAlert = (alertId) => {
    Alert.alert(
      'Delete Alert',
      'Are you sure you want to delete this alert?',
      [
        { text: 'Cancel', onPress: () => {} },
        {
          text: 'Delete',
          onPress: async () => {
            try {
              await deleteWithApiFallback(`/api/health-alerts/${alertId}`, {
                useAuth: true,
              });
              Alert.alert('Success', 'Alert deleted successfully');
              await loadAllAlerts();
            } catch (apiError) {
              Alert.alert('Error', apiError?.response?.data?.message || 'Unable to delete alert');
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  const severityOrder = useMemo(
    () => ({
      Critical: 4,
      High: 3,
      Medium: 2,
      Low: 1,
    }),
    []
  );

  const alertsSource = useMemo(() => (Array.isArray(allAlerts) ? allAlerts : []), [allAlerts]);

  const alertStats = useMemo(() => {
    const total = alertsSource.length;
    const active = alertsSource.filter((alert) => !alert?.isResolved).length;
    const critical = alertsSource.filter(
      (alert) => alert?.severity === 'Critical' && !alert?.isResolved
    ).length;
    const resolved = alertsSource.filter((alert) => alert?.isResolved).length;

    return { total, active, critical, resolved };
  }, [alertsSource]);

  const filteredAlerts = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filtered = alertsSource.filter((alert) => {
      if (filterType === 'active' && alert?.isResolved) {
        return false;
      }

      if (
        filterType === 'critical' &&
        !(alert?.severity === 'Critical' && !alert?.isResolved)
      ) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      const searchText = `${alert?.alertType || ''} ${alert?.description || ''} ${
        alert?.severity || ''
      }`
        .toLowerCase()
        .replace(/_/g, ' ');

      return searchText.includes(normalizedQuery);
    });

    return filtered.sort((firstAlert, secondAlert) => {
      if (sortType === 'severity') {
        const severityDelta =
          (severityOrder[secondAlert?.severity] || 0) -
          (severityOrder[firstAlert?.severity] || 0);

        if (severityDelta !== 0) {
          return severityDelta;
        }
      }

      return new Date(secondAlert?.createdAt || 0) - new Date(firstAlert?.createdAt || 0);
    });
  }, [alertsSource, filterType, searchQuery, severityOrder, sortType]);

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'Critical':
        return '#FF6B6B';
      case 'High':
        return '#F59E0B';
      case 'Medium':
        return '#3B82F6';
      case 'Low':
        return '#10B981';
      default:
        return '#6B7F95';
    }
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'Critical':
        return 'alert-circle';
      case 'High':
        return 'warning';
      case 'Medium':
        return 'information-circle';
      case 'Low':
        return 'checkmark-circle';
      default:
        return 'help-circle';
    }
  };

  if (initialLoading) {
    return (
      <ScreenLoader
        title="Loading Alerts"
        subtitle="Getting your health alerts..."
      />
    );
  }

  return (
    <View style={styles.container}>
      {/* Beautiful Gradient Header */}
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
          <Text style={styles.headerTitle}>Health Alerts</Text>
          <TouchableOpacity onPress={() => setCreateModalVisible(true)}>
            <Ionicons name="add-circle" size={28} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Filter Buttons */}
      <View style={styles.filterBar}>
        <TouchableOpacity
          style={[styles.filterButton, filterType === 'all' && styles.filterButtonActive]}
          onPress={() => setFilterType('all')}
        >
          <Text
            style={[
              styles.filterButtonText,
              filterType === 'all' && styles.filterButtonTextActive,
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, filterType === 'active' && styles.filterButtonActive]}
          onPress={() => setFilterType('active')}
        >
          <Text
            style={[
              styles.filterButtonText,
              filterType === 'active' && styles.filterButtonTextActive,
            ]}
          >
            Active
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, filterType === 'critical' && styles.filterButtonActive]}
          onPress={() => setFilterType('critical')}
        >
          <Text
            style={[
              styles.filterButtonText,
              filterType === 'critical' && styles.filterButtonTextActive,
            ]}
          >
            Critical
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{alertStats.total}</Text>
          <Text style={styles.summaryLabel}>Total</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{alertStats.active}</Text>
          <Text style={styles.summaryLabel}>Active</Text>
        </View>
        <View style={styles.summaryCardCritical}>
          <Text style={styles.summaryValueCritical}>{alertStats.critical}</Text>
          <Text style={styles.summaryLabelCritical}>Critical</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{alertStats.resolved}</Text>
          <Text style={styles.summaryLabel}>Resolved</Text>
        </View>
      </View>

      <View style={styles.toolsRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color="#6B7F95" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search alerts..."
            placeholderTextColor="#A0AEC0"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <TouchableOpacity
          style={styles.sortButton}
          onPress={() => setSortType((prevType) => (prevType === 'newest' ? 'severity' : 'newest'))}
        >
          <Ionicons name="swap-vertical" size={14} color="#1B86D4" />
          <Text style={styles.sortButtonText}>
            {sortType === 'newest' ? 'Newest' : 'Severity'}
          </Text>
        </TouchableOpacity>
      </View>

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
          {filteredAlerts.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="checkmark-circle" size={64} color="#CBD5E1" />
              <Text style={styles.emptyStateText}>No alerts</Text>
              <Text style={styles.emptyStateDescription}>
                {searchQuery.trim()
                  ? 'No alerts match your search.'
                  : "You're all set! No health alerts to show."}
              </Text>
            </View>
          ) : (
            <View>
              {filteredAlerts.map((alert) => (
                <View
                  key={alert._id}
                  style={[
                    styles.alertCard,
                    alert.severity === 'Critical' && styles.alertCardCritical,
                    alert.isResolved && styles.alertCardResolved,
                  ]}
                >
                  <View
                    style={[
                      styles.alertColorBar,
                      { backgroundColor: getSeverityColor(alert.severity) },
                    ]}
                  />

                  <View style={styles.alertContent}>
                    <View style={styles.alertHeader}>
                      <View style={styles.alertIconSection}>
                        <View
                          style={[
                            styles.alertIconBg,
                            { backgroundColor: getSeverityColor(alert.severity) + '20' },
                          ]}
                        >
                          <Ionicons
                            name={getSeverityIcon(alert.severity)}
                            size={24}
                            color={getSeverityColor(alert.severity)}
                          />
                        </View>
                      </View>

                      <View style={styles.alertMeta}>
                        <Text style={styles.alertTypeText}>{alert.alertType.replace(/_/g, ' ')}</Text>
                        <View style={styles.metaRow}>
                          <View
                            style={[
                              styles.severityBadge,
                              {
                                backgroundColor: getSeverityColor(alert.severity) + '20',
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.severityBadgeText,
                                {
                                  color: getSeverityColor(alert.severity),
                                },
                              ]}
                            >
                              {alert.severity}
                            </Text>
                          </View>
                          <Text style={styles.alertDate}>
                            {new Date(alert.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: '2-digit',
                            })}
                          </Text>
                        </View>
                      </View>

                      {alert.isResolved && (
                        <View style={styles.resolvedBadge}>
                          <Ionicons name="checkmark" size={16} color="#10B981" />
                        </View>
                      )}
                    </View>

                    <Text style={styles.alertDescription}>{alert.description}</Text>

                    {alert.measurementValue && (
                      <View style={styles.measurementBox}>
                        <Text style={styles.measurementLabel}>Current Value:</Text>
                        <Text style={styles.measurementValue}>{alert.measurementValue}</Text>
                        {alert.normalRange && (
                          <Text style={styles.normalRange}>Normal Range: {alert.normalRange}</Text>
                        )}
                      </View>
                    )}

                    {!alert.isResolved && (
                      <View style={styles.alertActions}>
                        <TouchableOpacity
                          style={styles.resolveBtn}
                          onPress={() => handleResolveAlert(alert._id)}
                        >
                          <Ionicons name="checkmark-circle" size={18} color="#10B981" />
                          <Text style={styles.resolveBtnText}>Mark Resolved</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.deleteBtn}
                          onPress={() => handleDeleteAlert(alert._id)}
                        >
                          <Ionicons name="trash" size={18} color="#EF4444" />
                          <Text style={styles.deleteBtnText}>Delete</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </Animated.View>

      {/* Create Alert Modal */}
      <Modal
        visible={createModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create New Alert</Text>
              <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
                <Ionicons name="close" size={24} color="#1B2B3F" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.formScroll}>
              {/* Alert Type Selection */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Alert Type *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
                  {ALERT_TYPES.map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.typeOption,
                        formData.alertType === type && styles.typeOptionSelected,
                      ]}
                      onPress={() => setFormData({ ...formData, alertType: type })}
                    >
                      <Text
                        style={[
                          styles.typeOptionText,
                          formData.alertType === type && styles.typeOptionTextSelected,
                        ]}
                      >
                        {type.replace(/_/g, ' ')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Severity Selection */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Severity Level *</Text>
                <View style={styles.severityGrid}>
                  {SEVERITY_LEVELS.map((level) => (
                    <TouchableOpacity
                      key={level}
                      style={[
                        styles.severityOption,
                        formData.severity === level && styles.severityOptionSelected,
                        { borderColor: getSeverityColor(level) },
                      ]}
                      onPress={() => setFormData({ ...formData, severity: level })}
                    >
                      <Text
                        style={[
                          styles.severityOptionText,
                          formData.severity === level && styles.severityOptionTextSelected,
                          { color: getSeverityColor(level) },
                        ]}
                      >
                        {level}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Description */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Description *</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Describe the health alert..."
                  placeholderTextColor="#A0AEC0"
                  value={formData.description}
                  onChangeText={(text) => setFormData({ ...formData, description: text })}
                  multiline
                  numberOfLines={4}
                />
              </View>

              {/* Measurement Value */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Measurement Value (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., 150/90 mmHg"
                  placeholderTextColor="#A0AEC0"
                  value={formData.measurementValue}
                  onChangeText={(text) => setFormData({ ...formData, measurementValue: text })}
                />
              </View>

              {/* Normal Range */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Normal Range (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., 120/80 mmHg"
                  placeholderTextColor="#A0AEC0"
                  value={formData.normalRange}
                  onChangeText={(text) => setFormData({ ...formData, normalRange: text })}
                />
              </View>

              {/* Create Button */}
              <TouchableOpacity
                style={styles.createButton}
                onPress={handleCreateAlert}
              >
                <LinearGradient
                  colors={['#1B86D4', '#0D5BA8']}
                  style={styles.createButtonGradient}
                >
                  <Text style={styles.createButtonText}>Create Alert</Text>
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
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E8EEF5',
  },
  filterButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F0F4F8',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  filterButtonActive: {
    backgroundColor: '#1B86D4',
    borderColor: '#1B86D4',
  },
  filterButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#6B7F95',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  summaryRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginTop: 10,
    marginBottom: 10,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8EEF5',
  },
  summaryCardCritical: {
    flex: 1,
    backgroundColor: '#FFF1F2',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1B2B3F',
  },
  summaryLabel: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7F95',
  },
  summaryValueCritical: {
    fontSize: 16,
    fontWeight: '900',
    color: '#DC2626',
  },
  summaryLabelCritical: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '700',
    color: '#B91C1C',
  },
  toolsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    paddingHorizontal: 10,
    height: 42,
    gap: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#1B2B3F',
    paddingVertical: 0,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    gap: 6,
  },
  sortButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1B86D4',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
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
  alertCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    marginBottom: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  alertCardCritical: {
    borderWidth: 2,
    borderColor: '#FF6B6B',
  },
  alertCardResolved: {
    opacity: 0.6,
  },
  alertColorBar: {
    height: 4,
    width: '100%',
  },
  alertContent: {
    padding: 16,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  alertIconSection: {
    marginRight: 12,
  },
  alertIconBg: {
    width: 46,
    height: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertMeta: {
    flex: 1,
  },
  alertTypeText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  severityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  severityBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  alertDate: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7F95',
  },
  resolvedBadge: {
    backgroundColor: '#E8F5E9',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertDescription: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1B2B3F',
    lineHeight: 20,
    marginBottom: 12,
  },
  measurementBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#3B82F6',
  },
  measurementLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7F95',
    marginBottom: 4,
  },
  measurementValue: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 4,
  },
  normalRange: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7F95',
  },
  alertActions: {
    flexDirection: 'row',
    gap: 10,
  },
  resolveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8F5E9',
    borderRadius: 10,
    paddingVertical: 10,
    gap: 6,
  },
  resolveBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#10B981',
  },
  deleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: 10,
    paddingVertical: 10,
    gap: 6,
  },
  deleteBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#EF4444',
  },

  // Modal Styles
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
  typeScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  typeOption: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#F0F4F8',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    marginRight: 10,
    marginBottom: 10,
  },
  typeOptionSelected: {
    backgroundColor: '#1B86D4',
    borderColor: '#1B86D4',
  },
  typeOptionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7F95',
  },
  typeOptionTextSelected: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  severityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  severityOption: {
    flex: 1,
    minWidth: '22%',
    borderWidth: 1.5,
    borderRadius: 8,
    paddingVertical: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  severityOptionSelected: {
    backgroundColor: 'rgba(27, 134, 212, 0.1)',
  },
  severityOptionText: {
    fontSize: 12,
    fontWeight: '800',
  },
  severityOptionTextSelected: {
    fontWeight: '900',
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
  createButton: {
    marginBottom: 30,
    marginTop: 10,
    borderRadius: 12,
    overflow: 'hidden',
  },
  createButtonGradient: {
    paddingVertical: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
});

export default HealthAlertsScreen;
