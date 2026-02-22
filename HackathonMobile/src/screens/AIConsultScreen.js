import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
  TextInput,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from '@react-native-vector-icons/ionicons';

const INITIAL_MESSAGES = [
  {
    id: 'bot-1',
    from: 'bot',
    text: 'Hi! I am your AI consult assistant. Ask me anything about Medicare or your healthcare benefits.',
  },
];

const QUICK_QUESTIONS = [
  'What is Medicare?',
  'Who is eligible?',
  'How to enroll?',
  'Does it cover prescriptions?',
];

function AIConsultScreen({ navigation }) {
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollToEnd({ animated: true });
    }
  }, [messages]);

  const addMessage = useCallback((message) => {
    setMessages((prev) => [...prev, message]);
  }, []);

  const getBotResponse = (text) => {
    const query = text.toLowerCase();

    if (query.includes('medicare') && query.includes('what')) {
      return 'Medicare is a federal health insurance program for people 65+ and some younger people with disabilities or specific conditions.';
    }

    if (query.includes('eligible') || query.includes('eligibility')) {
      return 'You may be eligible for Medicare if you are 65 or older, or if you have a qualifying disability, ALS, or end-stage renal disease.';
    }

    if (query.includes('enroll') || query.includes('enrollment')) {
      return 'You can enroll through Social Security. Initial Enrollment is around your 65th birthday. There are also Special and General Enrollment periods.';
    }

    if (query.includes('part a')) {
      return 'Part A generally covers hospital care, skilled nursing, hospice, and some home health services.';
    }

    if (query.includes('part b')) {
      return 'Part B covers doctor visits, outpatient care, preventive services, and some medical equipment.';
    }

    if (query.includes('part c') || query.includes('advantage')) {
      return 'Part C (Medicare Advantage) is offered by private insurers and bundles Part A and B, often with extra benefits.';
    }

    if (query.includes('part d') || query.includes('prescription') || query.includes('drug')) {
      return 'Part D covers prescription drugs. Plans vary by insurer, so check the formulary and pharmacy network.';
    }

    if (query.includes('cost') || query.includes('premium') || query.includes('price')) {
      return 'Costs depend on your plan. Part A is often premium-free; Part B has a monthly premium. Advantage and Part D premiums vary.';
    }

    if (query.includes('coverage') || query.includes('cover')) {
      return 'Medicare covers many services, including hospital care, doctor visits, preventive care, and some prescriptions. Coverage depends on your plan.';
    }

    if (query.includes('preventive') || query.includes('screening')) {
      return 'Medicare covers many preventive services like annual wellness visits and screenings. Eligibility can vary by plan.';
    }

    if (query.includes('help') || query.includes('support')) {
      return 'I can help explain Medicare basics. For personalized guidance, contact your local Medicare office or licensed advisor.';
    }

    return 'I can help with Medicare topics like eligibility, enrollment, costs, and coverage. Try asking a specific question.';
  };

  const handleSend = useCallback(() => {
    const trimmed = input.trim();
    if (!trimmed) return;

    const userMessage = {
      id: `user-${Date.now()}`,
      from: 'user',
      text: trimmed,
    };

    addMessage(userMessage);
    setInput('');

    const replyText = getBotResponse(trimmed);
    const botMessage = {
      id: `bot-${Date.now() + 1}`,
      from: 'bot',
      text: replyText,
    };

    setTimeout(() => addMessage(botMessage), 250);
  }, [addMessage, input]);

  const handleQuickQuestion = useCallback((question) => {
    setInput(question);
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1B86D4" />

      <LinearGradient
        colors={['#1B86D4', '#0D5BA8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" color="#fff" size={24} />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>AI Consult</Text>
          <Text style={styles.headerSubtitle}>Ask about Medicare</Text>
        </View>
        <Ionicons name="chatbubbles" size={24} color="#fff" />
      </LinearGradient>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.chatContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((message) => (
          <View
            key={message.id}
            style={message.from === 'user' ? styles.userBubble : styles.botBubble}
          >
            <Text style={message.from === 'user' ? styles.userText : styles.botText}>
              {message.text}
            </Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.quickQuestions}>
        {QUICK_QUESTIONS.map((question) => (
          <TouchableOpacity
            key={question}
            style={styles.quickChip}
            onPress={() => handleQuickQuestion(question)}
          >
            <Text style={styles.quickChipText}>{question}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Ask a Medicare question..."
          placeholderTextColor="#9AA2C5"
          value={input}
          onChangeText={setInput}
          multiline
        />
        <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
          <Ionicons name="send" size={18} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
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
    paddingBottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.2)',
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
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  chatContent: {
    paddingHorizontal: 16,
    paddingVertical: 18,
    gap: 12,
  },
  botBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 12,
    maxWidth: '85%',
    borderLeftWidth: 4,
    borderLeftColor: '#1B86D4',
  },
  botText: {
    color: '#1B2B3F',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#1B86D4',
    padding: 12,
    borderRadius: 12,
    maxWidth: '85%',
  },
  userText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  quickQuestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  quickChip: {
    backgroundColor: '#E0F2FE',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  quickChipText: {
    color: '#1B86D4',
    fontSize: 12,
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
