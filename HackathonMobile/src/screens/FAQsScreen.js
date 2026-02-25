import React, { useState, useCallback } from 'react';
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

const FAQsScreen = ({ navigation }) => {
  const [expandedId, setExpandedId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const faqData = [
    {
      id: 1,
      category: 'General',
      categoryIcon: 'help-circle',
      items: [
        {
          id: '1-1',
          question: 'What is this app about?',
          answer: 'This is a comprehensive healthcare management app that helps you book doctor appointments, track medical records, manage medicine schedules, monitor body metrics, and maintain daily health checklists.',
        },
        {
          id: '1-2',
          question: 'How do I create an account?',
          answer: 'Tap the Sign Up button on the login screen, enter your email, password, and phone number. Verify your email and you\'re ready to go!',
        },
        {
          id: '1-3',
          question: 'Is my data secure?',
          answer: 'Yes! All your medical data is encrypted and securely stored in our MongoDB database. We follow healthcare data privacy standards.',
        },
      ],
    },
    {
      id: 2,
      category: 'Appointments',
      categoryIcon: 'calendar',
      items: [
        {
          id: '2-1',
          question: 'How do I book an appointment?',
          answer: 'Go to Home > Book Appointment, select a doctor from our list, choose your preferred date, select an available time slot, and confirm the booking.',
        },
        {
          id: '2-2',
          question: 'Can I cancel an appointment?',
          answer: 'Yes! Go to Upcoming Appointments, find the appointment you want to cancel, and tap the cancel button. Cancellations are instant.',
        },
        {
          id: '2-3',
          question: 'How early should I book?',
          answer: 'It\'s recommended to book at least 24-48 hours in advance. However, we show available slots for the next 7 days.',
        },
        {
          id: '2-4',
          question: 'What if I miss my appointment?',
          answer: 'A reminder notification will be sent 24 hours before your appointment. You can reschedule it anytime from the Upcoming Appointments section.',
        },
      ],
    },
    {
      id: 3,
      category: 'Medical Records',
      categoryIcon: 'document-text',
      items: [
        {
          id: '3-1',
          question: 'How do I upload medical records?',
          answer: 'Navigate to Medical Records, tap the Upload button, select a file from your device, and it will be securely stored in your profile.',
        },
        {
          id: '3-2',
          question: 'What file formats are supported?',
          answer: 'We support PDF, JPG, PNG, and DOCX formats. Maximum file size is 10MB per document.',
        },
        {
          id: '3-3',
          question: 'Can I share my records with a doctor?',
          answer: 'Yes! During or after an appointment, you can share specific records with your doctor through the app.',
        },
      ],
    },
    {
      id: 4,
      category: 'Health Tracking',
      categoryIcon: 'fitness',
      items: [
        {
          id: '4-1',
          question: 'How do I log medicine intake?',
          answer: 'Go to Medicine Schedule, create a new medicine, set the dosage and frequency. The app will remind you at scheduled times.',
        },
        {
          id: '4-2',
          question: 'What metrics can I track?',
          answer: 'You can track weight, height, blood pressure, heart rate, steps, sleep hours, and BMI. All are displayed with health insights.',
        },
        {
          id: '4-3',
          question: 'How does BMI calculation work?',
          answer: 'BMI = weight (kg) / (height (cm))². Based on your BMI, we show color-coded health status: Underweight, Normal, Overweight, or Obese.',
        },
        {
          id: '4-4',
          question: 'Can I export my health data?',
          answer: 'Yes! You can download your health history as a PDF from your profile settings for sharing with healthcare providers.',
        },
      ],
    },
    {
      id: 5,
      category: 'Emergency & Alerts',
      categoryIcon: 'alert-circle',
      items: [
        {
          id: '5-1',
          question: 'How do I add emergency contacts?',
          answer: 'Go to Home > Health Tracking > Emergency Contacts, tap Add New, enter contact details, and save. Mark one as primary for quick access.',
        },
        {
          id: '5-2',
          question: 'How do health alerts work?',
          answer: 'You can set critical health alerts for abnormal readings. When triggered, you\'ll get instant notifications and can take action.',
        },
        {
          id: '5-3',
          question: 'Can I call emergency contacts directly?',
          answer: 'Yes! From the Emergency section, you can directly call your emergency contacts with one tap.',
        },
      ],
    },
    {
      id: 6,
      category: 'Account & Settings',
      categoryIcon: 'settings',
      items: [
        {
          id: '6-1',
          question: 'How do I update my profile?',
          answer: 'Go to Profile, tap Edit Profile, update your information, and save. You can change your photo, name, and contact details.',
        },
        {
          id: '6-2',
          question: 'How do I change my password?',
          answer: 'Go to Profile > Settings > Change Password, enter your current password and new password, then confirm.',
        },
        {
          id: '6-3',
          question: 'How do I logout?',
          answer: 'Go to Profile, scroll down, and tap Logout. You\'ll be logged out and returned to the login screen.',
        },
        {
          id: '6-4',
          question: 'How do I delete my account?',
          answer: 'Go to Profile > Settings > Delete Account. Note: This is permanent and cannot be undone. All your data will be deleted.',
        },
      ],
    },
  ];

  const filteredFaqs = faqData
    .map((category) => ({
      ...category,
      items: category.items.filter(
        (item) =>
          item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.answer.toLowerCase().includes(searchQuery.toLowerCase())
      ),
    }))
    .filter((category) => category.items.length > 0);

  const toggleExpand = useCallback((id) => {
    setExpandedId(expandedId === id ? null : id);
  }, [expandedId]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1B86D4" />

      {/* Header */}
      <LinearGradient
        colors={['#1B86D4', '#0D5BA8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" color="#fff" size={24} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>FAQs</Text>
          <Text style={styles.headerSubtitle}>Common questions answered</Text>
        </View>
      </LinearGradient>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#6B7F95" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search FAQs..."
          placeholderTextColor="#9AA2C5"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color="#6B7F95" />
          </TouchableOpacity>
        )}
      </View>

      {/* FAQ Content */}
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        {filteredFaqs.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="search" size={64} color="#CBD5E1" />
            <Text style={styles.emptyText}>No FAQs found</Text>
            <Text style={styles.emptySubtext}>Try a different search term</Text>
          </View>
        ) : (
          filteredFaqs.map((category) => (
            <View key={category.id} style={styles.categorySection}>
              {/* Category Header */}
              <View style={styles.categoryHeader}>
                <View style={styles.categoryIcon}>
                  <Ionicons name={category.categoryIcon} size={24} color="#1B86D4" />
                </View>
                <Text style={styles.categoryTitle}>{category.category}</Text>
              </View>

              {/* FAQ Items */}
              <View style={styles.faqItems}>
                {category.items.map((item) => (
                  <View key={item.id} style={styles.faqContainer}>
                    <TouchableOpacity
                      style={styles.faqQuestion}
                      onPress={() => toggleExpand(item.id)}
                      activeOpacity={0.8}
                    >
                      <View style={styles.questionContent}>
                        <Text style={styles.questionText}>{item.question}</Text>
                      </View>
                      <Ionicons
                        name={expandedId === item.id ? 'chevron-up' : 'chevron-down'}
                        size={24}
                        color="#1B86D4"
                      />
                    </TouchableOpacity>

                    {/* Expanded Answer */}
                    {expandedId === item.id && (
                      <View style={styles.answerContainer}>
                        <Text style={styles.answerText}>{item.answer}</Text>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            </View>
          ))
        )}

        {/* Contact Support */}
        <View style={styles.supportCard}>
          <View style={styles.supportIcon}>
            <Ionicons name="mail" size={32} color="#1B86D4" />
          </View>
          <Text style={styles.supportTitle}>Didn't find your answer?</Text>
          <Text style={styles.supportText}>Contact our support team for assistance</Text>
          <TouchableOpacity style={styles.supportButton}>
            <Text style={styles.supportButtonText}>Contact Support</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4F8',
  },

  // Header
  header: {
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 2,
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    fontWeight: '600',
  },

  // Search
  searchContainer: {
    marginHorizontal: 16,
    marginVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: '#E0E4F0',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    color: '#1B2B3F',
    fontSize: 14,
    fontWeight: '600',
  },

  // Content
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    paddingBottom: 30,
  },

  // Empty State
  emptyState: {
    height: 400,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B7F95',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 13,
    color: '#9AA2C5',
    marginTop: 6,
  },

  // Category
  categorySection: {
    marginBottom: 24,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  categoryIcon: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: 'rgba(27, 134, 212, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1B2B3F',
  },

  // FAQ Items
  faqItems: {
    gap: 8,
  },
  faqContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  faqQuestion: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: '#F8F9FF',
    borderLeftWidth: 3,
    borderLeftColor: '#1B86D4',
  },
  questionContent: {
    flex: 1,
    marginRight: 12,
  },
  questionText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1B2B3F',
    lineHeight: 20,
  },
  answerContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#E0E4F0',
  },
  answerText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7F95',
    lineHeight: 20,
  },

  // Support Card
  supportCard: {
    backgroundColor: '#F0F9FF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginTop: 16,
    borderWidth: 1.5,
    borderColor: '#1B86D4',
  },
  supportIcon: {
    width: 60,
    height: 60,
    borderRadius: 14,
    backgroundColor: 'rgba(27, 134, 212, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  supportTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 6,
    textAlign: 'center',
  },
  supportText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7F95',
    textAlign: 'center',
    marginBottom: 14,
  },
  supportButton: {
    backgroundColor: '#1B86D4',
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  supportButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
});

export default FAQsScreen;
