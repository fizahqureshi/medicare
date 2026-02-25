import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  LayoutAnimation,
  UIManager,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from '@react-native-vector-icons/ionicons';
import { getWithApiFallback } from '../config/httpClient';

const QUICK_QUESTIONS = [
  'What should I do if I miss a medicine?',
  'How can I prepare for my next appointment?',
  'My BP is high. What should I do now?',
  'Give me a healthy routine for today',
  'When should I use emergency contact?',
];

const INITIAL_BOT_MESSAGE = {
  id: 'bot-initial',
  from: 'bot',
  text: 'I am your patient care assistant. I can guide you about medicines, appointments, health alerts, and daily care routines. Share your question in simple words.',
};

const makeMessage = (id, from, text) => ({ id, from, text });

const toLower = (value) => String(value || '').toLowerCase();

const hasAny = (text, keywords) => keywords.some((keyword) => text.includes(keyword));

const getMissedDoseResponse = () => {
  return 'If you miss a dose, avoid taking a double dose unless your doctor has advised it. Check your medicine label, take it when remembered if it is safe, and keep your next dose timing regular. If this happens often, use your Medicine Schedule reminders.';
};

const getAppointmentPrepResponse = (context) => {
  const nextAppointmentText = context.nextAppointment
    ? `Your next appointment is with ${context.nextAppointment.doctorName || 'your doctor'} on ${new Date(
        context.nextAppointment.date
      ).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })} at ${context.nextAppointment.time || 'scheduled time'}.`
    : 'I cannot see a confirmed upcoming appointment right now.';

  return `${nextAppointmentText}\n\nBefore appointment: 1) keep symptom notes, 2) carry medicine list, 3) note BP/sugar readings, 4) write 2-3 key questions for doctor.`;
};

const getHighBpResponse = () => {
  return 'If BP is high: sit calmly for 5 minutes, recheck after 30 minutes, reduce salt/caffeine today, and monitor symptoms (chest pain, severe headache, breathing issues). If severe symptoms appear, use Emergency Contacts immediately.';
};

const getEmergencyResponse = () => {
  return 'Use Emergency Contact when you have severe chest pain, fainting, breathing trouble, stroke-like symptoms, heavy bleeding, or sudden confusion. In immediate danger, call ambulance helpline and inform your primary emergency contact.';
};

const getRoutineResponse = (context) => {
  const medicineText = context.todayMedicinesCount > 0
    ? `You have ${context.todayMedicinesCount} medicine task(s) today.`
    : 'No medicine tasks are currently listed for today.';

  return `${medicineText}\n\nSuggested routine:\n• Morning: hydration + BP/heart-rate check\n• Daytime: medicines on schedule + 30 min walk\n• Evening: low-salt meal + stress breathing\n• Night: 7+ hours sleep target`;
};

const getAlertResponse = (context) => {
  if (context.criticalAlertsCount > 0) {
    return `You currently have ${context.criticalAlertsCount} critical alert(s). Please review Health Alerts screen first, follow the latest advice, and contact doctor/emergency support if symptoms worsen.`;
  }

  return 'No critical alerts detected right now. Keep monitoring vitals regularly and update your checklist daily.';
};

const getGeneralResponse = () => {
  return 'I can help with patient-side guidance: medicine schedule, health alerts, appointments, BP/sugar tracking, sleep, and daily checklist planning. Ask one specific health-management question.';
};

const buildPatientResponse = (query, context) => {
  const text = toLower(query);

  if (hasAny(text, ['miss', 'missed', 'skip', 'dose', 'medicine'])) {
    return getMissedDoseResponse();
  }

  if (hasAny(text, ['appointment', 'doctor visit', 'follow-up', 'visit'])) {
    return getAppointmentPrepResponse(context);
  }

  if (hasAny(text, ['high bp', 'blood pressure high', 'bp high', 'hypertension'])) {
    return getHighBpResponse();
  }

  if (hasAny(text, ['emergency', 'urgent', 'ambulance', 'danger'])) {
    return getEmergencyResponse();
  }

  if (hasAny(text, ['routine', 'daily plan', 'today plan', 'lifestyle', 'health routine'])) {
    return getRoutineResponse(context);
  }

  if (hasAny(text, ['alert', 'critical', 'warning'])) {
    return getAlertResponse(context);
  }

  if (hasAny(text, ['sleep', 'water', 'walk', 'diet', 'stress'])) {
    return 'For better recovery: drink enough water, take a 30-minute walk, reduce salt/sugar, sleep 7+ hours, and do 10-minute stress management exercise. Use Daily Checklist to stay consistent.';
  }

  return getGeneralResponse();
};

function AIConsultScreen({ navigation }) {
  const [messages, setMessages] = useState([INITIAL_BOT_MESSAGE]);
  const [input, setInput] = useState('');
  const [inputHeight, setInputHeight] = useState(44);
  const [isTyping, setIsTyping] = useState(false);
  const [loadingContext, setLoadingContext] = useState(true);
  const [patientContext, setPatientContext] = useState({
    userName: 'Patient',
    todayMedicinesCount: 0,
    criticalAlertsCount: 0,
    upcomingCount: 0,
    nextAppointment: null,
  });

  const scrollRef = useRef(null);

  const scrollToLatest = useCallback((animated = true) => {
    if (scrollRef.current) {
      scrollRef.current.scrollToEnd({ animated });
    }
  }, []);

  const loadPatientContext = useCallback(async () => {
    setLoadingContext(true);

    try {
      const [dashboardRes, medicinesRes, alertsRes, appointmentRes] = await Promise.allSettled([
        getWithApiFallback('/api/user/dashboard', { useAuth: true }),
        getWithApiFallback('/api/medicines/today', { useAuth: true }),
        getWithApiFallback('/api/health-alerts/critical', { useAuth: true }),
        getWithApiFallback('/api/appointments/upcoming', { useAuth: true }),
      ]);

      const dashboardPayload =
        dashboardRes.status === 'fulfilled' ? dashboardRes.value?.data?.data || dashboardRes.value?.data : null;
      const medicinePayload =
        medicinesRes.status === 'fulfilled' ? medicinesRes.value?.data?.data || medicinesRes.value?.data : [];
      const alertPayload =
        alertsRes.status === 'fulfilled' ? alertsRes.value?.data?.data || alertsRes.value?.data : [];
      const appointmentPayload =
        appointmentRes.status === 'fulfilled' ? appointmentRes.value?.data?.data || appointmentRes.value?.data : [];

      const upcomingList = Array.isArray(appointmentPayload) ? appointmentPayload : [];

      setPatientContext({
        userName: dashboardPayload?.user?.name || 'Patient',
        todayMedicinesCount: Array.isArray(medicinePayload) ? medicinePayload.length : 0,
        criticalAlertsCount: Array.isArray(alertPayload) ? alertPayload.length : 0,
        upcomingCount: upcomingList.length,
        nextAppointment: upcomingList[0] || null,
      });
    } catch (error) {
      setPatientContext((prev) => ({
        ...prev,
      }));
    } finally {
      setLoadingContext(false);
    }
  }, []);

  useEffect(() => {
    loadPatientContext();
  }, [loadPatientContext]);

  useEffect(() => {
    if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  useEffect(() => {
    scrollToLatest(true);
  }, [messages, isTyping, scrollToLatest]);

  useEffect(() => {
    const keyboardShowSub = Keyboard.addListener('keyboardDidShow', () => {
      setTimeout(() => {
        scrollToLatest(false);
      }, 80);
    });

    return () => {
      keyboardShowSub.remove();
    };
  }, [scrollToLatest]);

  const contextChips = useMemo(() => {
    return [
      `Medicines today: ${patientContext.todayMedicinesCount}`,
      `Critical alerts: ${patientContext.criticalAlertsCount}`,
      `Upcoming visits: ${patientContext.upcomingCount}`,
    ];
  }, [patientContext.criticalAlertsCount, patientContext.todayMedicinesCount, patientContext.upcomingCount]);

  const addMessage = useCallback((message) => {
    setMessages((prevMessages) => [...prevMessages, message]);
  }, []);

  const triggerBotReply = useCallback(
    (queryText) => {
      setIsTyping(true);

      setTimeout(() => {
        const responseText = buildPatientResponse(queryText, patientContext);
        addMessage(makeMessage(`bot-${Date.now()}`, 'bot', responseText));
        setIsTyping(false);
      }, 320);
    },
    [addMessage, patientContext]
  );

  const handleSend = useCallback(() => {
    const messageText = input.trim();
    if (!messageText) {
      return;
    }

    addMessage(makeMessage(`user-${Date.now()}`, 'user', messageText));
    setInput('');
    triggerBotReply(messageText);
  }, [addMessage, input, triggerBotReply]);

  const handleQuickQuestion = useCallback(
    (question) => {
      addMessage(makeMessage(`user-${Date.now()}`, 'user', question));
      triggerBotReply(question);
    },
    [addMessage, triggerBotReply]
  );

  const handleResetChat = () => {
    setMessages([INITIAL_BOT_MESSAGE]);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 8}
    >
      <StatusBar barStyle="light-content" backgroundColor="#1B86D4" />

      <LinearGradient
        colors={['#1B86D4', '#0D5BA8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" color="#fff" size={22} />
        </TouchableOpacity>

        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>AI Consult</Text>
          <Text style={styles.headerSubtitle}>Patient-side health assistant</Text>
        </View>

        <TouchableOpacity style={styles.resetButton} onPress={handleResetChat}>
          <Ionicons name="refresh" color="#fff" size={18} />
        </TouchableOpacity>
      </LinearGradient>

      <View style={styles.contextCard}>
        <Text style={styles.contextTitle}>Hello, {patientContext.userName}</Text>
        <Text style={styles.contextSubtitle}>
          {loadingContext
            ? 'Syncing your latest health context...'
            : 'Responses are personalized using your app data.'}
        </Text>
        <View style={styles.contextChipRow}>
          {contextChips.map((chip) => (
            <View key={chip} style={styles.contextChip}>
              <Text style={styles.contextChipText}>{chip}</Text>
            </View>
          ))}
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.chatContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scrollToLatest(false)}
      >
        {messages.map((message) => (
          <View key={message.id} style={message.from === 'user' ? styles.userBubble : styles.botBubble}>
            <Text style={message.from === 'user' ? styles.userText : styles.botText}>{message.text}</Text>
          </View>
        ))}

        {isTyping ? (
          <View style={styles.botBubbleTyping}>
            <Text style={styles.botTypingText}>Assistant is typing...</Text>
          </View>
        ) : null}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.quickQuestions}
        keyboardShouldPersistTaps="handled"
      >
        {QUICK_QUESTIONS.map((question) => (
          <TouchableOpacity
            key={question}
            style={styles.quickChip}
            onPress={() => handleQuickQuestion(question)}
          >
            <Text style={styles.quickChipText}>{question}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.safetyNote}>
        <Ionicons name="shield-checkmark" size={14} color="#DC2626" />
        <Text style={styles.safetyText}>
          For emergency symptoms, use Emergency Contacts or ambulance helpline immediately.
        </Text>
      </View>

      <View style={styles.inputBar}>
        <TextInput
          style={[styles.input, { height: inputHeight }]}
          placeholder="Ask about medicine, alerts, appointment, routine..."
          placeholderTextColor="#9AA2C5"
          value={input}
          onChangeText={setInput}
          onFocus={() => scrollToLatest(false)}
          onContentSizeChange={(event) => {
            const nextHeight = Math.max(44, Math.min(120, event.nativeEvent.contentSize.height + 20));
            if (Math.abs(nextHeight - inputHeight) > 1) {
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              setInputHeight(nextHeight);
            }
          }}
          multiline
        />
        <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
          <Ionicons name="send" size={18} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4F8',
  },
  header: {
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  resetButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  contextCard: {
    marginHorizontal: 16,
    marginTop: -4,
    marginBottom: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 7,
    elevation: 2,
  },
  contextTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#1B2B3F',
  },
  contextSubtitle: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7F95',
  },
  contextChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    gap: 6,
  },
  contextChip: {
    backgroundColor: '#EEF2FF',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  contextChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  chatContent: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
  },
  botBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 12,
    maxWidth: '87%',
    borderLeftWidth: 4,
    borderLeftColor: '#1B86D4',
  },
  botBubbleTyping: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#64748B',
  },
  botTypingText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
  },
  botText: {
    color: '#1B2B3F',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#1B86D4',
    padding: 12,
    borderRadius: 12,
    maxWidth: '87%',
  },
  userText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  quickQuestions: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 8,
  },
  quickChip: {
    backgroundColor: '#E0F2FE',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  quickChipText: {
    color: '#0C4A6E',
    fontSize: 12,
    fontWeight: '700',
  },
  safetyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  safetyText: {
    flex: 1,
    color: '#B91C1C',
    fontSize: 11,
    fontWeight: '700',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E7FF',
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F8FAFF',
    color: '#1B2B3F',
    fontSize: 13,
    fontWeight: '600',
  },
  sendButton: {
    marginLeft: 10,
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#1B86D4',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default AIConsultScreen;
