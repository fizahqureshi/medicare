import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from '@react-native-vector-icons/ionicons';

const CATEGORY_ORDER = ['Medication', 'Health Monitoring', 'Lifestyle', 'Appointment'];

const CATEGORY_CONFIG = {
  Medication: {
    icon: 'medical',
    color: '#2563EB',
  },
  'Health Monitoring': {
    icon: 'pulse',
    color: '#DC2626',
  },
  Lifestyle: {
    icon: 'leaf',
    color: '#059669',
  },
  Appointment: {
    icon: 'calendar',
    color: '#7C3AED',
  },
};

const IMPORTANT_TITLES = ['Check Blood Pressure', 'Check Blood Sugar', 'Upcoming appointment confirmed'];

const getCurrentTimestamp = () => {
  return new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

const createTask = (id, title, category) => ({
  id,
  title,
  category,
  completed: false,
  timestamp: null,
});

const INITIAL_TASKS = [
  createTask('med-1', 'Morning BP medicine', 'Medication'),
  createTask('med-2', 'Sugar control tablet', 'Medication'),
  createTask('med-3', 'Vitamin D supplement', 'Medication'),

  createTask('hm-1', 'Check Blood Pressure', 'Health Monitoring'),
  createTask('hm-2', 'Check Heart Rate', 'Health Monitoring'),
  createTask('hm-3', 'Check Blood Sugar', 'Health Monitoring'),
  createTask('hm-4', '30-minute walk', 'Health Monitoring'),

  createTask('life-1', 'Low salt diet followed', 'Lifestyle'),
  createTask('life-2', 'Drink 8 glasses of water', 'Lifestyle'),
  createTask('life-3', '7+ hours sleep', 'Lifestyle'),
  createTask('life-4', 'Stress management exercise', 'Lifestyle'),

  createTask('app-1', 'Upcoming appointment confirmed', 'Appointment'),
  createTask('app-2', 'Lab test scheduled', 'Appointment'),
  createTask('app-3', 'Follow-up booked', 'Appointment'),
];

function ProgressBar({ progress }) {
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${progress}%` }]} />
    </View>
  );
}

function TaskRow({ task, onToggle }) {
  const isImportant = IMPORTANT_TITLES.includes(task.title);

  return (
    <TouchableOpacity
      style={[
        styles.taskRow,
        task.completed && styles.taskRowCompleted,
        isImportant && !task.completed && styles.taskRowImportant,
      ]}
      activeOpacity={0.88}
      onPress={() => onToggle(task.id)}
    >
      <View style={[styles.checkbox, task.completed && styles.checkboxChecked]}>
        {task.completed ? <Ionicons name="checkmark" size={14} color="#FFFFFF" /> : null}
      </View>

      <View style={styles.taskTextWrap}>
        <Text style={[styles.taskTitle, task.completed && styles.taskTitleCompleted]}>{task.title}</Text>
        {task.completed && task.timestamp ? (
          <Text style={styles.taskTimestamp}>Taken at {task.timestamp}</Text>
        ) : null}
      </View>

      {isImportant && !task.completed ? (
        <View style={styles.importantBadge}>
          <Text style={styles.importantBadgeText}>Important</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

function DailyChecklistScreen() {
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [bpInput, setBpInput] = useState('120');
  const [sleepInput, setSleepInput] = useState('7');

  const completedCount = useMemo(() => tasks.filter((task) => task.completed).length, [tasks]);
  const totalCount = tasks.length;
  const completionPercentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const groupedTasks = useMemo(() => {
    return CATEGORY_ORDER.map((category) => ({
      category,
      tasks: tasks.filter((task) => task.category === category),
    }));
  }, [tasks]);

  const addSmartTask = (taskId, title, category) => {
    setTasks((prevTasks) => {
      const alreadyExists = prevTasks.some((task) => task.id === taskId);
      if (alreadyExists) {
        return prevTasks;
      }

      return [
        ...prevTasks,
        {
          id: taskId,
          title,
          category,
          completed: false,
          timestamp: null,
        },
      ];
    });
  };

  const handleApplySmartChecks = () => {
    const bpValue = Number(bpInput);
    const sleepHours = Number(sleepInput);

    if (Number.isFinite(bpValue) && bpValue > 140) {
      addSmartTask('smart-bp-recheck', 'Recheck BP after 30 minutes', 'Health Monitoring');
    }

    if (Number.isFinite(sleepHours) && sleepHours < 5) {
      addSmartTask('smart-rest', 'Take 20-minute rest today', 'Lifestyle');
    }
  };

  const toggleTask = (taskId) => {
    setTasks((prevTasks) =>
      prevTasks.map((task) => {
        if (task.id !== taskId) {
          return task;
        }

        const nextCompleted = !task.completed;

        return {
          ...task,
          completed: nextCompleted,
          timestamp: nextCompleted ? getCurrentTimestamp() : null,
        };
      })
    );
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1B86D4', '#0D5BA8']} style={styles.header}>
        <Text style={styles.headerTitle}>Daily Checklist</Text>
        <Text style={styles.headerSubtitle}>Track your daily health routine</Text>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.progressCard}>
          <View style={styles.progressTopRow}>
            <Text style={styles.progressTitle}>Tasks Completed ({completedCount}/{totalCount})</Text>
            <Text style={styles.progressPercent}>{completionPercentage}%</Text>
          </View>
          <ProgressBar progress={completionPercentage} />
        </View>

        <View style={styles.smartCard}>
          <Text style={styles.smartTitle}>Smart Health Check</Text>
          <Text style={styles.smartSubtitle}>Enter values to auto-suggest critical tasks</Text>

          <View style={styles.smartInputRow}>
            <View style={styles.smartInputBlock}>
              <Text style={styles.smartLabel}>BP Value</Text>
              <TextInput
                style={styles.smartInput}
                placeholder="e.g., 150"
                placeholderTextColor="#9CA3AF"
                value={bpInput}
                onChangeText={(value) => setBpInput(value.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
              />
            </View>

            <View style={styles.smartInputBlock}>
              <Text style={styles.smartLabel}>Sleep Hours</Text>
              <TextInput
                style={styles.smartInput}
                placeholder="e.g., 4"
                placeholderTextColor="#9CA3AF"
                value={sleepInput}
                onChangeText={(value) => setSleepInput(value.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          <TouchableOpacity style={styles.smartActionButton} onPress={handleApplySmartChecks}>
            <Ionicons name="sparkles" size={16} color="#FFFFFF" />
            <Text style={styles.smartActionText}>Apply Smart Suggestions</Text>
          </TouchableOpacity>
        </View>

        {groupedTasks.map(({ category, tasks: categoryTasks }) => {
          const categoryMeta = CATEGORY_CONFIG[category];

          return (
            <View key={category} style={styles.categoryCard}>
              <View style={styles.categoryHeader}>
                <View style={[styles.categoryIconWrap, { backgroundColor: `${categoryMeta.color}1A` }]}>
                  <Ionicons name={categoryMeta.icon} size={18} color={categoryMeta.color} />
                </View>
                <Text style={styles.categoryTitle}>{category}</Text>
              </View>

              <View style={styles.taskList}>
                {categoryTasks.map((task) => (
                  <TaskRow key={task.id} task={task} onToggle={toggleTask} />
                ))}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6FB',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  headerSubtitle: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.85)',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 14,
  },
  progressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 7,
    elevation: 2,
  },
  progressTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  progressTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1F2937',
    flex: 1,
  },
  progressPercent: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0D5BA8',
  },
  progressTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 999,
  },
  smartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 7,
    elevation: 2,
  },
  smartTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1F2937',
  },
  smartSubtitle: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  smartInputRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  smartInputBlock: {
    flex: 1,
  },
  smartLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
    marginBottom: 6,
  },
  smartInput: {
    height: 42,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
    backgroundColor: '#F9FAFB',
  },
  smartActionButton: {
    marginTop: 12,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#0D5BA8',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  smartActionText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  categoryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 7,
    elevation: 2,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  categoryIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1F2937',
  },
  taskList: {
    gap: 8,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    backgroundColor: '#FFFFFF',
    gap: 10,
  },
  taskRowCompleted: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
    opacity: 0.75,
  },
  taskRowImportant: {
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxChecked: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  taskTextWrap: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
  },
  taskTitleCompleted: {
    color: '#4B5563',
  },
  taskTimestamp: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
  },
  importantBadge: {
    backgroundColor: '#DC2626',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  importantBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});

export default DailyChecklistScreen;
