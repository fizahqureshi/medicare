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

function EmergencyContactScreen({ navigation }) {
  const [contacts, setContacts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingContactId, setEditingContactId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    relationship: '',
    phone: '',
    email: '',
    isPrimary: false,
  });

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const loadEmergencyContacts = useCallback(async () => {
    try {
      const response = await getWithApiFallback('/api/emergency-contacts', {
        useAuth: true,
      });
      setContacts(response?.data || []);
    } catch (apiError) {
      const status = apiError?.response?.status;
      if (status === 401) {
        navigation.replace('Login');
        return;
      }
      Alert.alert('Error', 'Unable to load emergency contacts');
    }
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      loadEmergencyContacts();
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }).start();
    }, [fadeAnim, loadEmergencyContacts])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadEmergencyContacts();
    setRefreshing(false);
  };

  const openAddModal = () => {
    setEditingContactId(null);
    setFormData({
      name: '',
      relationship: '',
      phone: '',
      email: '',
      isPrimary: false,
    });
    setModalVisible(true);
  };

  const openEditModal = (contact) => {
    setEditingContactId(contact._id);
    setFormData({
      name: contact.name,
      relationship: contact.relationship,
      phone: contact.phone,
      email: contact.email,
      isPrimary: contact.isPrimary,
    });
    setModalVisible(true);
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Please enter contact name');
      return false;
    }
    if (!formData.relationship) {
      Alert.alert('Error', 'Please select relationship');
      return false;
    }
    if (!formData.phone.trim()) {
      Alert.alert('Error', 'Please enter phone number');
      return false;
    }

    const phoneRegex = /^[0-9]{10}$/;
    const cleanPhone = formData.phone.replace(/\D/g, '');
    if (!phoneRegex.test(cleanPhone)) {
      Alert.alert('Error', 'Please enter a valid 10-digit phone number');
      return false;
    }

    return true;
  };

  const handleSaveContact = async () => {
    if (!validateForm()) return;

    try {
      if (editingContactId) {
        // Update existing contact
        await putWithApiFallback(`/api/emergency-contacts/${editingContactId}`, formData, {
          useAuth: true,
        });
        Alert.alert('Success', 'Emergency contact updated successfully');
      } else {
        // Add new contact
        await postWithApiFallback('/api/emergency-contacts/add', formData, {
          useAuth: true,
        });
        Alert.alert('Success', 'Emergency contact added successfully');
      }
      setModalVisible(false);
      await loadEmergencyContacts();
    } catch (apiError) {
      Alert.alert('Error', apiError?.response?.data?.message || 'Unable to save contact');
    }
  };

  const handleDeleteContact = (contactId) => {
    Alert.alert(
      'Delete Contact',
      'Are you sure you want to delete this emergency contact?',
      [
        { text: 'Cancel', onPress: () => {} },
        {
          text: 'Delete',
          onPress: async () => {
            try {
              await deleteWithApiFallback(`/api/emergency-contacts/${contactId}`, {
                useAuth: true,
              });
              Alert.alert('Success', 'Emergency contact deleted successfully');
              await loadEmergencyContacts();
            } catch (apiError) {
              Alert.alert('Error', apiError?.response?.data?.message || 'Unable to delete contact');
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  const relationshipOptions = ['Parent', 'Sibling', 'Spouse', 'Child', 'Friend', 'Other'];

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
          <TouchableOpacity onPress={() => navigation.goBack}>
            <Ionicons name="chevron-back" size={28} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Emergency Contacts</Text>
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
          {contacts.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="person-add" size={64} color="#CBD5E1" />
              <Text style={styles.emptyStateText}>No emergency contacts added yet</Text>
              <Text style={styles.emptyStateDescription}>
                Add emergency contacts so they can be notified in critical situations
              </Text>
            </View>
          ) : (
            <View>
              <Text style={styles.sectionTitle}>Your Emergency Contacts</Text>
              {contacts.map((contact) => (
                <View
                  key={contact._id}
                  style={[
                    styles.contactCard,
                    contact.isPrimary && styles.primaryContactCard,
                  ]}
                >
                  {contact.isPrimary && (
                    <View style={styles.primaryBadge}>
                      <Ionicons name="star" size={12} color="#F59E0B" />
                      <Text style={styles.primaryBadgeText}>Primary</Text>
                    </View>
                  )}

                  <View style={styles.contactHeader}>
                    <View style={styles.contactIconBg}>
                      <Ionicons name="person-circle" size={32} color="#1B86D4" />
                    </View>
                    <View style={styles.contactInfo}>
                      <Text style={styles.contactName}>{contact.name}</Text>
                      <Text style={styles.contactRelationship}>{contact.relationship}</Text>
                    </View>
                  </View>

                  <View style={styles.contactDetails}>
                    <View style={styles.detailRow}>
                      <Ionicons name="call" size={16} color="#1B86D4" />
                      <Text style={styles.detailText}>{contact.phone}</Text>
                    </View>
                    {contact.email && (
                      <View style={styles.detailRow}>
                        <Ionicons name="mail" size={16} color="#1B86D4" />
                        <Text style={styles.detailText}>{contact.email}</Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.contactActions}>
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => openEditModal(contact)}
                    >
                      <Ionicons name="pencil" size={18} color="#1B86D4" />
                      <Text style={styles.actionButtonText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.deleteButton]}
                      onPress={() => handleDeleteContact(contact._id)}
                    >
                      <Ionicons name="trash" size={18} color="#EF4444" />
                      <Text style={[styles.actionButtonText, styles.deleteButtonText]}>
                        Delete
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </Animated.View>

      {/* Add/Edit Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingContactId ? 'Edit Contact' : 'Add Emergency Contact'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#1B2B3F" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.formScroll}>
              {/* Name Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Full Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter full name"
                  placeholderTextColor="#A0AEC0"
                  value={formData.name}
                  onChangeText={(text) => setFormData({ ...formData, name: text })}
                />
              </View>

              {/* Relationship Selection */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Relationship *</Text>
                <View style={styles.relationshipGrid}>
                  {relationshipOptions.map((option) => (
                    <TouchableOpacity
                      key={option}
                      style={[
                        styles.relationshipOption,
                        formData.relationship === option && styles.relationshipOptionSelected,
                      ]}
                      onPress={() => setFormData({ ...formData, relationship: option })}
                    >
                      <Text
                        style={[
                          styles.relationshipOptionText,
                          formData.relationship === option &&
                            styles.relationshipOptionTextSelected,
                        ]}
                      >
                        {option}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Phone Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Phone Number *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="10-digit phone number"
                  placeholderTextColor="#A0AEC0"
                  value={formData.phone}
                  onChangeText={(text) => setFormData({ ...formData, phone: text })}
                  keyboardType="phone-pad"
                />
              </View>

              {/* Email Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter email address"
                  placeholderTextColor="#A0AEC0"
                  value={formData.email}
                  onChangeText={(text) => setFormData({ ...formData, email: text })}
                  keyboardType="email-address"
                />
              </View>

              {/* Primary Contact Toggle */}
              <View style={styles.checkboxGroup}>
                <TouchableOpacity
                  style={styles.checkbox}
                  onPress={() => setFormData({ ...formData, isPrimary: !formData.isPrimary })}
                >
                  <Ionicons
                    name={formData.isPrimary ? 'checkbox' : 'checkbox-outline'}
                    size={24}
                    color={formData.isPrimary ? '#1B86D4' : '#CBD5E1'}
                  />
                </TouchableOpacity>
                <Text style={styles.checkboxLabel}>Set as primary contact</Text>
              </View>

              {/* Save Button */}
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveContact}
              >
                <LinearGradient
                  colors={['#1B86D4', '#0D5BA8']}
                  style={styles.saveButtonGradient}
                >
                  <Text style={styles.saveButtonText}>
                    {editingContactId ? 'Update Contact' : 'Add Contact'}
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
    textAlign: 'center',
  },
  emptyStateDescription: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7F95',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 16,
    letterSpacing: 0.4,
  },
  contactCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryContactCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  primaryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBF0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 12,
    gap: 4,
  },
  primaryBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#F59E0B',
  },
  contactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  contactIconBg: {
    marginRight: 12,
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 4,
  },
  contactRelationship: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7F95',
  },
  contactDetails: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  detailText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1B2B3F',
  },
  contactActions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF1FF',
    borderRadius: 10,
    paddingVertical: 10,
    gap: 6,
  },
  deleteButton: {
    backgroundColor: '#FEE2E2',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1B86D4',
  },
  deleteButtonText: {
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
    maxHeight: '85%',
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
    letterSpacing: 0.5,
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
    letterSpacing: 0.3,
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
  relationshipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  relationshipOption: {
    flex: 1,
    minWidth: '30%',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  relationshipOptionSelected: {
    borderColor: '#1B86D4',
    backgroundColor: '#EEF1FF',
  },
  relationshipOptionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7F95',
    textAlign: 'center',
  },
  relationshipOptionTextSelected: {
    color: '#1B86D4',
    fontWeight: '900',
  },
  checkboxGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingVertical: 10,
  },
  checkbox: {
    marginRight: 10,
  },
  checkboxLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1B2B3F',
  },
  saveButton: {
    marginBottom: 30,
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
    letterSpacing: 0.5,
  },
});

export default EmergencyContactScreen;
