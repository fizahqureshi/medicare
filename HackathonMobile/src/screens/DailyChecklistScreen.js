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
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { getWithApiFallback, postWithApiFallback } from '../config/httpClient';

function DailyChecklistScreen({ navigation }) {
  const [checklist, setChecklist] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [history, setHistory] = useState([]);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const getCompletionBadgeColor = (percentage) => {
    if (percentage >= 80) {
      return { backgroundColor: '#D1FAE5', textColor: '#065F46' };
    } else if (percentage >= 50) {
      return { backgroundColor: '#FEF3C7', textColor: '#92400E' };
    } else {
      return { backgroundColor: '#DBEAFE', textColor: '#1E40AF' };
    }
  };

  const loadChecklist = useCallback(async () => {
    try {
      const [todayRes, historyRes] = await Promise.all([
        getWithApiFallback('/api/daily-checklist/today', { useAuth: true }),
        getWithApiFallback('/api/daily-checklist/history?days=14', { useAuth: true }),
      ]);

      setChecklist(todayRes?.data || null);
      setHistory(historyRes?.data || []);
    } catch (apiError) {
      const status = apiError?.response?.status;
      if (status === 401) {
        navigation.replace('Login');
        return;
      }
      console.log('Error loading checklist');
    }
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      loadChecklist();
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }).start();
    }, [fadeAnim, loadChecklist])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadChecklist();
    setRefreshing(false);
  };

  const updateWaterIntake = async (amount) => {
    if (!checklist) return;
    try {
      await postWithApiFallback(
        '/api/daily-checklist/water',
        { completed: amount },
        { useAuth: true }
      );
      await loadChecklist();
    } catch (apiError) {
      Alert.alert('Error', 'Failed to update water intake');
    }
  };

  const updateExercise = async () => {
    if (!checklist) return;
    try {
      const newStatus = !checklist.exercise.isCompleted;
      await postWithApiFallback(
        '/api/daily-checklist/exercise',
        {
          completed: newStatus ? 30 : 0,
          isCompleted: newStatus,
        },
        { useAuth: true }
      );
      await loadChecklist();
    } catch (apiError) {
      Alert.alert('Error', 'Failed to update exercise');
    }
  };

  const updateSleep = async (hours) => {
    if (!checklist) return;
    try {
      await postWithApiFallback(
        '/api/daily-checklist/sleep',
        { completed: hours },
        { useAuth: true }
      );
      await loadChecklist();
    } catch (apiError) {
      Alert.alert('Error', 'Failed to update sleep');
    }
  };

  const updateMedication = async () => {
    if (!checklist) return;
    try {
      const newStatus = !checklist.medication.isCompleted;
      await postWithApiFallback(
        '/api/daily-checklist/medication',
        { isCompleted: newStatus },
        { useAuth: true }
      );
      await loadChecklist();
    } catch (apiError) {
      Alert.alert('Error', 'Failed to update medication status');
    }
  };

  const updateMeals = async (count) => {
    if (!checklist) return;
    try {
      await postWithApiFallback(
        '/api/daily-checklist/meals',
        { completed: count },
        { useAuth: true }
      );
      await loadChecklist();
    } catch (apiError) {
      Alert.alert('Error', 'Failed to update meals');
    }
  };

  if (!checklist) {
    return (
      <View style={styles.container}>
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
            <Text style={styles.headerTitle}>Daily Checklist</Text>
            <View style={styles.headerSpacer} />
          </View>
        </LinearGradient>
        <View style={styles.emptyState}>
          <Ionicons name="hourglass" size={64} color="#CBD5E1" />
          <Text style={styles.emptyStateText}>Loading...</Text>
        </View>
      </View>
    );
  }

  const completionPercentage = Math.round(checklist.completionPercentage || 0);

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
          <Text style={styles.headerTitle}>Daily Checklist</Text>
          <View style={styles.headerSpacer} />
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
          {/* Progress Card */}
          <View style={styles.progressCard}>
            <View style={styles.progressTop}>
              <View style={styles.progressCircle}>
                <Text style={styles.progressDone}>{completionPercentage}%</Text>
                <Text style={styles.progressLabel}>Complete</Text>
              </View>
              <View style={styles.statusText}>
                <Text style={styles.statusDate}>
                  {new Date().toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                  })}
                </Text>
                <Text style={styles.statusTime}>
                  {completionPercentage === 100 ? '🎉 All goals met!' : 'Keep going!'}
                </Text>
              </View>
            </View>
          </View>

          {/* Water Intake */}
          <View style={styles.checklistCard}>
            <View style={styles.cardHeader}>
              <Ionicons name="water" size={24} color="#3B82F6" />
              <View style={styles.cardTitleContainer}>
                <Text style={styles.cardTitle}>Water Intake</Text>
                <Text style={styles.cardSubtitle}>
                  {checklist.waterIntake.completed} / {checklist.waterIntake.target} glasses
                </Text>
              </View>
            </View>
            <View style={styles.cupsContainer}>
              {Array.from({ length: checklist.waterIntake.target }).map((_, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.cupButton,
                    i < checklist.waterIntake.completed && styles.cupButtonFilled,
                  ]}
                  onPress={() => {
                    const newCount = i < checklist.waterIntake.completed ? i : i + 1;
                    updateWaterIntake(newCount);
                  }}
                >
                  <Ionicons
                    name={i < checklist.waterIntake.completed ? 'water' : 'water-outline'}
                    size={20}
                    color={i < checklist.waterIntake.completed ? '#FFFFFF' : '#3B82F6'}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Exercise */}
          <View style={styles.checklistCard}>
            <View style={styles.cardHeader}>
              <Ionicons
                name={checklist.exercise.isCompleted ? 'checkmark-circle' : 'radio-button-off'}
                size={24}
                color={checklist.exercise.isCompleted ? '#10B981' : '#9CA3AF'}
              />
              <View style={styles.cardTitleContainer}>
                <Text style={styles.cardTitle}>Exercise</Text>
                <Text style={styles.cardSubtitle}>30 minutes of activity</Text>
              </View>
            </View>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                checklist.exercise.isCompleted && styles.toggleButtonActive,
              ]}
              onPress={updateExercise}
            >
              <Text style={styles.toggleButtonText}>
                {checklist.exercise.isCompleted ? '✓ Done' : 'Mark Done'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Sleep */}
          <View style={styles.checklistCard}>
            <View style={styles.cardHeader}>
              <Ionicons name="moon" size={24} color="#8B5CF6" />
              <View style={styles.cardTitleContainer}>
                <Text style={styles.cardTitle}>Sleep</Text>
                <Text style={styles.cardSubtitle}>
                  {checklist.sleep.completed} / {checklist.sleep.target} hours
                </Text>
              </View>
            </View>
            <View style={styles.sleepButtons}>
              <TouchableOpacity
                onPress={() => {
                  const newVal = Math.max(0, checklist.sleep.completed - 1);
                  updateSleep(newVal);
                }}
                style={styles.sleepBtn}
              >
                <Ionicons name="remove-circle" size={20} color="#EF4444" />
              </TouchableOpacity>
              <Text style={styles.sleepValue}>{checklist.sleep.completed}h</Text>
              <TouchableOpacity
                onPress={() => {
                  const newVal = Math.min(24, checklist.sleep.completed + 1);
                  updateSleep(newVal);
                }}
                style={styles.sleepBtn}
              >
                <Ionicons name="add-circle" size={20} color="#10B981" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Medication */}
          <View style={styles.checklistCard}>
            <View style={styles.cardHeader}>
              <Ionicons
                name={checklist.medication.isCompleted ? 'checkmark-circle' : 'radio-button-off'}
                size={24}
                color={checklist.medication.isCompleted ? '#10B981' : '#9CA3AF'}
              />
              <View style={styles.cardTitleContainer}>
                <Text style={styles.cardTitle}>Medication</Text>
                <Text style={styles.cardSubtitle}>All medicines taken on time</Text>
              </View>
            </View>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                checklist.medication.isCompleted && styles.toggleButtonActive,
              ]}
              onPress={updateMedication}
            >
              <Text style={styles.toggleButtonText}>
                {checklist.medication.isCompleted ? '✓ Done' : 'Mark Done'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Healthy Meals */}
          <View style={styles.checklistCard}>
            <View style={styles.cardHeader}>
              <Ionicons name="restaurant" size={24} color="#EC4899" />
              <View style={styles.cardTitleContainer}>
                <Text style={styles.cardTitle}>Healthy Meals</Text>
                <Text style={styles.cardSubtitle}>
                  {checklist.healthyMeals.completed} / {checklist.healthyMeals.target}
                </Text>
              </View>
            </View>
            <View style={styles.mealsContainer}>
              {Array.from({ length: checklist.healthyMeals.target }).map((_, i) => {
                const mealNames = ['🍳 Breakfast', '🍲 Lunch', '🥗 Dinner'];
                return (
                  <TouchableOpacity
                    key={i}
                    style={[
                      styles.mealButton,
                      i < checklist.healthyMeals.completed && styles.mealButtonActive,
                    ]}
                    onPress={() => {
                      const newCount = i < checklist.healthyMeals.completed ? i : i + 1;
                      updateMeals(newCount);
                    }}
                  >
                    <Text style={styles.mealButtonText}>{mealNames[i]}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* History */}
          {history.length > 1 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Recent History</Text>
              {history.slice(0, 7).map((item, index) => (
                <View key={index} style={styles.historyCard}>
                  <View style={styles.historyHeader}>
                    <Text style={styles.historyDate}>
                      {new Date(item.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </Text>
                    <View
                      style={[
                        styles.completionBadge,
                        { backgroundColor: getCompletionBadgeColor(item.completionPercentage).backgroundColor }
                      ]}
                    >
                      <Text
                        style={[
                          styles.completionBadgeText,
                          { color: getCompletionBadgeColor(item.completionPercentage).textColor }
                        ]}
                      >
                        {Math.round(item.completionPercentage)}%
                      </Text>
                    </View>
                  </View>
                  <View style={styles.historyStats}>
                    <Text style={styles.historyStatItem}>
                      💧 {item.waterIntake.completed}/{item.waterIntake.target}
                    </Text>
                    <Text style={styles.historyStatItem}>
                      🏃 {item.exercise.isCompleted ? '✓' : '✗'}
                    </Text>
                    <Text style={styles.historyStatItem}>🌙 {item.sleep.completed}h</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </Animated.View>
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
  headerSpacer: {
    width: 28,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  progressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  progressTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F0F4F8',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#1B86D4',
  },
  progressDone: {
    fontSize: 32,
    fontWeight: '900',
    color: '#1B86D4',
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7F95',
    marginTop: 4,
  },
  statusText: {
    flex: 1,
    marginLeft: 20,
  },
  statusDate: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7F95',
    marginBottom: 8,
  },
  statusTime: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1B2B3F',
  },
  checklistCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  cardTitleContainer: {
    marginLeft: 12,
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1B2B3F',
  },
  cardSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7F95',
    marginTop: 4,
  },
  cupsContainer: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  cupButton: {
    width: '18%',
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
  },
  cupButtonFilled: {
    backgroundColor: '#3B82F6',
  },
  toggleButton: {
    backgroundColor: '#F0F4F8',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E8EEF5',
  },
  toggleButtonActive: {
    backgroundColor: '#D1FAE5',
    borderColor: '#10B981',
  },
  toggleButtonText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1B2B3F',
  },
  sleepButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  sleepBtn: {
    padding: 8,
  },
  sleepValue: {
    fontSize: 24,
    fontWeight: '900',
    color: '#1B2B3F',
    minWidth: 60,
    textAlign: 'center',
  },
  mealsContainer: {
    gap: 10,
  },
  mealButton: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#FDF2F8',
    borderWidth: 1.5,
    borderColor: '#FBCFE8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mealButtonActive: {
    backgroundColor: '#FCE7F3',
    borderColor: '#EC4899',
  },
  mealButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1B2B3F',
  },
  section: {
    marginTop: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 12,
  },
  historyCard: {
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
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  historyDate: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1B86D4',
  },
  completionBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  completionBadgeText: {
    fontSize: 12,
    fontWeight: '900',
  },
  historyStats: {
    flexDirection: 'row',
    gap: 12,
  },
  historyStatItem: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7F95',
  },
  emptyState: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#6B7F95',
    marginTop: 16,
  },
});

export default DailyChecklistScreen;
