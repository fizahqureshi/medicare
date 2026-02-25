import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Linking,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useFocusEffect } from '@react-navigation/native';
import {
  deleteWithApiFallback,
  getWithApiFallback,
  postWithApiFallback,
  putWithApiFallback,
} from '../config/httpClient';
import ScreenLoader from '../components/ScreenLoader';

const RELATIONSHIP_OPTIONS = ['Parent', 'Sibling', 'Spouse', 'Child', 'Friend', 'Other'];

function EmergencyContactScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [records, setRecords] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [savingContact, setSavingContact] = useState(false);
  const [editingContactId, setEditingContactId] = useState(null);
  const [contactForm, setContactForm] = useState({
    name: '',
    relationship: 'Parent',
    phone: '',
    email: '',
    isPrimary: false,
  });

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const normalizeContacts = useCallback((payload) => {
    if (Array.isArray(payload)) {
      return payload;
    }

    if (Array.isArray(payload?.data)) {
      return payload.data;
    }

    return [];
  }, []);

  const loadProfile = useCallback(async () => {
    try {
      const response = await getWithApiFallback('/api/user/profile', { useAuth: true });
      setProfile(response?.data || null);
    } catch (apiError) {
      if (apiError?.response?.status === 401) {
        navigation.replace('Login');
      }
    }
  }, [navigation]);

  const loadRecords = useCallback(async () => {
    try {
      const response = await getWithApiFallback('/api/records', { useAuth: true });
      setRecords(Array.isArray(response?.data) ? response.data : []);
    } catch (apiError) {
      if (apiError?.response?.status === 401) {
        navigation.replace('Login');
      }
    }
  }, [navigation]);

  const loadContacts = useCallback(async () => {
    try {
      const response = await getWithApiFallback('/api/emergency-contacts', { useAuth: true });
      setContacts(normalizeContacts(response?.data));
    } catch (apiError) {
      if (apiError?.response?.status === 401) {
        navigation.replace('Login');
        return;
      }

      Alert.alert('Error', 'Unable to load emergency contacts');
      setContacts([]);
    }
  }, [navigation, normalizeContacts]);

  const loadAllData = useCallback(async () => {
    await Promise.allSettled([loadProfile(), loadRecords(), loadContacts()]);
    setInitialLoading(false);
  }, [loadContacts, loadProfile, loadRecords]);

  useFocusEffect(
    useCallback(() => {
      loadAllData();
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }).start();
    }, [fadeAnim, loadAllData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAllData();
    setRefreshing(false);
  };

  const primaryContact = useMemo(() => {
    if (!Array.isArray(contacts) || contacts.length === 0) {
      return null;
    }

    return contacts.find((contact) => contact?.isPrimary) || contacts[0] || null;
  }, [contacts]);

  const otherContacts = useMemo(() => {
    if (!Array.isArray(contacts) || contacts.length === 0) {
      return [];
    }

    if (!primaryContact?._id) {
      return contacts.slice(1);
    }

    return contacts.filter((contact) => contact?._id !== primaryContact._id);
  }, [contacts, primaryContact]);

  const latestMedication = useMemo(() => {
    return records.find((record) => record?.medicines?.trim())?.medicines?.trim() || 'Not specified';
  }, [records]);

  const latestCondition = useMemo(() => {
    return records.find((record) => record?.diagnosis?.trim())?.diagnosis?.trim() || 'Not specified';
  }, [records]);

  const allergiesText = useMemo(() => {
    return profile?.allergies?.trim?.() || 'Not specified';
  }, [profile]);

  const bloodGroupText = useMemo(() => {
    return profile?.bloodGroup?.trim?.() || 'Not specified';
  }, [profile]);

  const assignedDoctor = useMemo(() => {
    return records.find((record) => record?.doctorName?.trim()) || null;
  }, [records]);

  const sanitizePhone = useCallback((phoneValue) => {
    if (!phoneValue) {
      return '';
    }

    return String(phoneValue).replace(/[^0-9+]/g, '');
  }, []);

  const handleCall = useCallback(async (phoneValue, label = 'contact') => {
    const cleanedPhone = sanitizePhone(phoneValue);

    if (!cleanedPhone) {
      Alert.alert('Unavailable', `No valid phone number found for ${label}.`);
      return;
    }

    const callUrl = `tel:${cleanedPhone}`;

    try {
      const supported = await Linking.canOpenURL(callUrl);
      if (!supported) {
        Alert.alert('Error', 'Calling is not supported on this device.');
        return;
      }

      await Linking.openURL(callUrl);
    } catch (error) {
      Alert.alert('Error', 'Unable to start the call. Please try again.');
    }
  }, [sanitizePhone]);

  const handleMessage = useCallback(async (phoneValue, label = 'contact') => {
    const cleanedPhone = sanitizePhone(phoneValue);

    if (!cleanedPhone) {
      Alert.alert('Unavailable', `No valid phone number found for ${label}.`);
      return;
    }

    const smsUrl = `sms:${cleanedPhone}`;

    try {
      const supported = await Linking.canOpenURL(smsUrl);
      if (!supported) {
        Alert.alert('Error', 'Messaging is not supported on this device.');
        return;
      }

      await Linking.openURL(smsUrl);
    } catch (error) {
      Alert.alert('Error', 'Unable to open messaging right now.');
    }
  }, [sanitizePhone]);

  const handleSendSOS = useCallback(() => {
    if (!primaryContact) {
      Alert.alert('No Primary Contact', 'Please add at least one emergency contact first.');
      return;
    }

    Alert.alert(
      'Send SOS Alert',
      `This will immediately call ${primaryContact.name}. Continue?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call Now',
          style: 'destructive',
          onPress: () => handleCall(primaryContact.phone, primaryContact.name || 'primary contact'),
        },
      ]
    );
  }, [handleCall, primaryContact]);

  const handleNearbyHospitals = useCallback(async () => {
    const mapsUrl = 'https://www.google.com/maps/search/nearby+hospitals';

    try {
      const supported = await Linking.canOpenURL(mapsUrl);
      if (!supported) {
        Alert.alert('Error', 'Unable to open maps on this device.');
        return;
      }

      await Linking.openURL(mapsUrl);
    } catch (error) {
      Alert.alert('Error', 'Unable to open nearby hospitals.');
    }
  }, []);

  const handleAssignedDoctor = useCallback(() => {
    const doctorPhone = assignedDoctor?.doctorPhone || assignedDoctor?.phone || '';

    if (!doctorPhone) {
      Alert.alert('Doctor Contact Missing', 'Assigned doctor phone number is not available in your records yet.');
      return;
    }

    handleCall(doctorPhone, assignedDoctor?.doctorName || 'assigned doctor');
  }, [assignedDoctor, handleCall]);

  const resetContactForm = useCallback(() => {
    setContactForm({
      name: '',
      relationship: 'Parent',
      phone: '',
      email: '',
      isPrimary: contacts.length === 0,
    });
  }, [contacts.length]);

  const openAddContactModal = useCallback(() => {
    setEditingContactId(null);
    resetContactForm();
    setAddModalVisible(true);
  }, [resetContactForm]);

  const openEditContactModal = useCallback((contact) => {
    setEditingContactId(contact?._id || null);
    setContactForm({
      name: contact?.name || '',
      relationship: contact?.relationship || 'Parent',
      phone: contact?.phone || '',
      email: contact?.email || '',
      isPrimary: Boolean(contact?.isPrimary),
    });
    setAddModalVisible(true);
  }, []);

  const validateContactForm = useCallback(() => {
    if (!contactForm.name.trim()) {
      Alert.alert('Required', 'Please enter contact name.');
      return false;
    }

    if (!contactForm.relationship.trim()) {
      Alert.alert('Required', 'Please select relationship.');
      return false;
    }

    const cleanedPhone = contactForm.phone.replace(/\D/g, '');
    if (!cleanedPhone || cleanedPhone.length !== 11) {
      Alert.alert('Invalid Phone', 'Please enter a valid 11-digit phone number.');
      return false;
    }

    return true;
  }, [contactForm.name, contactForm.phone, contactForm.relationship]);

  const handleSaveContact = useCallback(async () => {
    if (!validateContactForm()) {
      return;
    }

    try {
      setSavingContact(true);

      const payload = {
        name: contactForm.name.trim(),
        relationship: contactForm.relationship,
        phone: contactForm.phone.trim(),
        email: contactForm.email.trim(),
        isPrimary: contactForm.isPrimary,
      };

      if (editingContactId) {
        await putWithApiFallback(`/api/emergency-contacts/${editingContactId}`, payload, {
          useAuth: true,
        });
      } else {
        await postWithApiFallback('/api/emergency-contacts/add', payload, { useAuth: true });
      }

      setAddModalVisible(false);
      setEditingContactId(null);
      await loadContacts();
      Alert.alert(
        'Success',
        editingContactId
          ? 'Emergency contact updated successfully.'
          : 'Emergency contact added successfully.'
      );
    } catch (apiError) {
      Alert.alert('Error', apiError?.response?.data?.message || 'Unable to save contact.');
    } finally {
      setSavingContact(false);
    }
  }, [contactForm, editingContactId, loadContacts, validateContactForm]);

  const handleDeleteContact = useCallback((contact) => {
    if (!contact?._id) {
      return;
    }

    Alert.alert(
      'Delete Contact',
      `Are you sure you want to delete ${contact.name || 'this contact'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteWithApiFallback(`/api/emergency-contacts/${contact._id}`, {
                useAuth: true,
              });
              await loadContacts();
              Alert.alert('Success', 'Emergency contact deleted successfully.');
            } catch (apiError) {
              Alert.alert('Error', apiError?.response?.data?.message || 'Unable to delete contact.');
            }
          },
        },
      ]
    );
  }, [loadContacts]);

  if (initialLoading) {
    return <ScreenLoader title="Loading Emergency Help" subtitle="Preparing emergency support details..." />;
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#DC2626', '#B91C1C']} style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Emergency Support</Text>
            <Text style={styles.headerSubtitle}>Fast access to life saving actions</Text>
          </View>
          <View style={styles.headerRightPlaceholder} />
        </View>
      </LinearGradient>

      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#DC2626" />}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.emergencyBanner}>
            <View style={styles.bannerIconWrap}>
              <Ionicons name="warning" size={18} color="#B91C1C" />
            </View>
            <Text style={styles.emergencyBannerText}>In urgent situations, use SOS to call your primary contact instantly.</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Ionicons name="medkit" size={20} color="#DC2626" />
              <Text style={styles.cardTitle}>Emergency Medical Info</Text>
            </View>

            <View style={styles.medicalGrid}>
              <View style={styles.medicalInfoCard}>
                <View style={styles.medicalInfoHead}>
                  <Ionicons name="water" size={14} color="#DC2626" />
                  <Text style={styles.infoLabel}>Blood Group</Text>
                </View>
                <Text style={styles.infoValue}>{bloodGroupText}</Text>
              </View>

              <View style={styles.medicalInfoCard}>
                <View style={styles.medicalInfoHead}>
                  <Ionicons name="warning-outline" size={14} color="#DC2626" />
                  <Text style={styles.infoLabel}>Allergies</Text>
                </View>
                <Text style={styles.infoValue}>{allergiesText}</Text>
              </View>

              <View style={styles.medicalInfoCard}>
                <View style={styles.medicalInfoHead}>
                  <Ionicons name="flask-outline" size={14} color="#DC2626" />
                  <Text style={styles.infoLabel}>Current Medications</Text>
                </View>
                <Text style={styles.infoValue}>{latestMedication}</Text>
              </View>

              <View style={styles.medicalInfoCard}>
                <View style={styles.medicalInfoHead}>
                  <Ionicons name="fitness-outline" size={14} color="#DC2626" />
                  <Text style={styles.infoLabel}>Chronic Conditions</Text>
                </View>
                <Text style={styles.infoValue}>{latestCondition}</Text>
              </View>
            </View>
          </View>

          <LinearGradient colors={['#FFF6F6', '#FFEDEE']} style={[styles.card, styles.primaryCard]}>
            <View style={styles.primaryTopRow}>
              <View>
                <Text style={styles.primaryTitle}>Emergency Contact</Text>
                <Text style={styles.primarySubtitle}>Your first point of contact in emergency</Text>
              </View>
              <View style={styles.primaryBadge}>
                <Text style={styles.primaryBadgeText}>Main Contact</Text>
              </View>
            </View>

            {primaryContact ? (
              <>
                <Text style={styles.primaryName}>{primaryContact.name}</Text>
                <Text style={styles.primaryMeta}>{primaryContact.relationship || 'Relationship not set'}</Text>
                <View style={styles.phoneRow}>
                  <Ionicons name="call" size={16} color="#DC2626" />
                  <Text style={styles.primaryPhone}>{primaryContact.phone || 'No phone number'}</Text>
                </View>
                <TouchableOpacity
                  style={styles.callNowButton}
                  activeOpacity={0.9}
                  onPress={() => handleCall(primaryContact.phone, primaryContact.name || 'primary contact')}
                >
                  <Ionicons name="call" size={18} color="#FFFFFF" />
                  <Text style={styles.callNowText}>Call Now</Text>
                </TouchableOpacity>

                <View style={styles.primaryActionsRow}>
                  <TouchableOpacity
                    style={styles.secondaryActionButton}
                    onPress={() => openEditContactModal(primaryContact)}
                  >
                    <Ionicons name="pencil" size={16} color="#B91C1C" />
                    <Text style={styles.secondaryActionText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.secondaryActionButton, styles.secondaryDeleteButton]}
                    onPress={() => handleDeleteContact(primaryContact)}
                  >
                    <Ionicons name="trash" size={16} color="#DC2626" />
                    <Text style={styles.secondaryDeleteText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View style={styles.emptyPrimaryState}>
                <Ionicons name="person-add-outline" size={18} color="#B91C1C" />
                <Text style={styles.emptyInlineText}>No emergency contact available yet.</Text>
              </View>
            )}
          </LinearGradient>

          <View style={styles.sectionBlock}>
            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionTitle}>Other Emergency Contacts</Text>
              <TouchableOpacity style={styles.addContactButton} onPress={openAddContactModal}>
                <Ionicons name="add" size={16} color="#FFFFFF" />
                <Text style={styles.addContactButtonText}>Add Contact</Text>
              </TouchableOpacity>
            </View>
            {otherContacts.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.emptyInlineText}>No additional contacts available.</Text>
              </View>
            ) : (
              otherContacts.map((contact) => (
                <View key={contact._id || `${contact.name}-${contact.phone}`} style={styles.contactCard}>
                  <View style={styles.contactAvatar}>
                    <Ionicons name="person" size={16} color="#DC2626" />
                  </View>
                  <View style={styles.contactLeft}>
                    <Text style={styles.contactName}>{contact.name}</Text>
                    <Text style={styles.contactRelationship}>{contact.relationship || 'Relationship not set'}</Text>
                  </View>
                  <View style={styles.contactActions}>
                    <TouchableOpacity
                      style={styles.iconAction}
                      onPress={() => handleCall(contact.phone, contact.name || 'contact')}
                    >
                      <Ionicons name="call" size={18} color="#DC2626" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.iconAction}
                      onPress={() => handleMessage(contact.phone, contact.name || 'contact')}
                    >
                      <Ionicons name="chatbubble-ellipses" size={18} color="#DC2626" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.iconAction}
                      onPress={() => openEditContactModal(contact)}
                    >
                      <Ionicons name="pencil" size={18} color="#DC2626" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.iconAction}
                      onPress={() => handleDeleteContact(contact)}
                    >
                      <Ionicons name="trash" size={18} color="#DC2626" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>

          <TouchableOpacity style={styles.sosButton} activeOpacity={0.9} onPress={handleSendSOS}>
            <Ionicons name="warning" size={22} color="#FFFFFF" />
            <Text style={styles.sosButtonText}>SEND SOS ALERT</Text>
          </TouchableOpacity>

          <View style={styles.quickHelpCard}>
            <Text style={styles.quickHelpTitle}>Quick Help</Text>

            <TouchableOpacity style={styles.quickHelpButton} onPress={handleAssignedDoctor}>
              <Ionicons name="medkit-outline" size={18} color="#1F2937" />
              <Text style={styles.quickHelpButtonText}>Call Assigned Doctor</Text>
              <Ionicons name="chevron-forward" size={16} color="#6B7280" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.quickHelpButton} onPress={handleNearbyHospitals}>
              <Ionicons name="business-outline" size={18} color="#1F2937" />
              <Text style={styles.quickHelpButtonText}>Nearby Hospitals</Text>
              <Ionicons name="chevron-forward" size={16} color="#6B7280" />
            </TouchableOpacity>

            <TouchableOpacity style={[styles.quickHelpButton, styles.ambulanceButton]} onPress={() => handleCall('1122', 'ambulance helpline')}>
              <Ionicons name="car-outline" size={18} color="#FFFFFF" />
              <Text style={styles.ambulanceButtonText}>Ambulance Helpline</Text>
              <Ionicons name="chevron-forward" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </Animated.View>

      <Modal
        visible={addModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAddModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingContactId ? 'Edit Emergency Contact' : 'Add Emergency Contact'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setAddModalVisible(false);
                  setEditingContactId(null);
                }}
              >
                <Ionicons name="close" size={22} color="#111827" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalContent}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Name</Text>
                <TextInput
                  style={styles.textInput}
                  value={contactForm.name}
                  onChangeText={(text) => setContactForm((prev) => ({ ...prev, name: text }))}
                  placeholder="Enter full name"
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Phone</Text>
                <TextInput
                  style={styles.textInput}
                  value={contactForm.phone}
                  onChangeText={(text) =>
                    setContactForm((prev) => ({
                      ...prev,
                      phone: text.replace(/\D/g, '').slice(0, 11),
                    }))
                  }
                  placeholder="Enter 11-digit phone number"
                  keyboardType="phone-pad"
                  placeholderTextColor="#9CA3AF"
                  maxLength={11}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email (Optional)</Text>
                <TextInput
                  style={styles.textInput}
                  value={contactForm.email}
                  onChangeText={(text) => setContactForm((prev) => ({ ...prev, email: text }))}
                  placeholder="Enter email address"
                  keyboardType="email-address"
                  placeholderTextColor="#9CA3AF"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Relationship</Text>
                <View style={styles.relationshipChips}>
                  {RELATIONSHIP_OPTIONS.map((option) => (
                    <TouchableOpacity
                      key={option}
                      style={[
                        styles.relationshipChip,
                        contactForm.relationship === option && styles.relationshipChipActive,
                      ]}
                      onPress={() => setContactForm((prev) => ({ ...prev, relationship: option }))}
                    >
                      <Text
                        style={[
                          styles.relationshipChipText,
                          contactForm.relationship === option && styles.relationshipChipTextActive,
                        ]}
                      >
                        {option}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TouchableOpacity
                style={styles.primaryToggleRow}
                onPress={() => setContactForm((prev) => ({ ...prev, isPrimary: !prev.isPrimary }))}
              >
                <Ionicons
                  name={contactForm.isPrimary ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={contactForm.isPrimary ? '#DC2626' : '#9CA3AF'}
                />
                <Text style={styles.primaryToggleText}>Set as primary emergency contact</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.saveContactButton, savingContact && styles.saveContactButtonDisabled]}
                disabled={savingContact}
                onPress={handleSaveContact}
              >
                <Text style={styles.saveContactButtonText}>
                  {savingContact ? 'Saving...' : editingContactId ? 'Update Contact' : 'Save Contact'}
                </Text>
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
    backgroundColor: '#F5F7FB',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.16)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  headerSubtitle: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.85)',
  },
  headerRightPlaceholder: {
    width: 36,
    height: 36,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 14,
  },
  emergencyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  bannerIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FECACA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emergencyBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#991B1B',
    lineHeight: 17,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1F2937',
  },
  medicalGrid: {
    gap: 10,
  },
  medicalInfoCard: {
    backgroundColor: '#FAFBFD',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EEF2F7',
  },
  medicalInfoHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#6B7280',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
    lineHeight: 18,
  },
  primaryCard: {
    borderWidth: 1,
    borderColor: '#FECACA',
    overflow: 'hidden',
  },
  primaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  primaryTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#991B1B',
  },
  primarySubtitle: {
    marginTop: 3,
    fontSize: 11,
    fontWeight: '600',
    color: '#7F1D1D',
  },
  primaryBadge: {
    backgroundColor: '#DC2626',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  primaryBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  primaryName: {
    fontSize: 19,
    fontWeight: '900',
    color: '#111827',
    marginBottom: 2,
  },
  primaryMeta: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4B5563',
    marginBottom: 8,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  primaryPhone: {
    fontSize: 14,
    fontWeight: '800',
    color: '#991B1B',
  },
  emptyPrimaryState: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF1F2',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  callNowButton: {
    height: 46,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  callNowText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  primaryActionsRow: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 10,
  },
  secondaryActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: 10,
    paddingVertical: 10,
    gap: 6,
  },
  secondaryDeleteButton: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  secondaryActionText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#B91C1C',
  },
  secondaryDeleteText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#DC2626',
  },
  sectionBlock: {
    gap: 10,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1F2937',
  },
  addContactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#DC2626',
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  addContactButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  contactCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  contactAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  contactLeft: {
    flex: 1,
    marginRight: 10,
  },
  contactName: {
    fontSize: 15,
    fontWeight: '900',
    color: '#111827',
    marginBottom: 3,
  },
  contactRelationship: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  contactActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconAction: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FFF1F2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sosButton: {
    marginTop: 4,
    height: 54,
    borderRadius: 14,
    backgroundColor: '#B91C1C',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    shadowColor: '#B91C1C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  sosButtonText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  quickHelpCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
    gap: 10,
  },
  quickHelpTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#1F2937',
  },
  quickHelpButton: {
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 12,
  },
  quickHelpButtonText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
    marginLeft: 8,
  },
  ambulanceButton: {
    backgroundColor: '#DC2626',
  },
  ambulanceButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  emptyInlineText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '86%',
    paddingTop: 14,
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F7',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#111827',
  },
  modalContent: {
    paddingTop: 14,
    paddingBottom: 12,
    gap: 12,
  },
  inputGroup: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#374151',
  },
  textInput: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 12,
    color: '#111827',
    fontSize: 14,
    fontWeight: '600',
    backgroundColor: '#FAFAFA',
  },
  relationshipChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  relationshipChip: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#FFFFFF',
  },
  relationshipChipActive: {
    borderColor: '#FCA5A5',
    backgroundColor: '#FFF1F2',
  },
  relationshipChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
  },
  relationshipChipTextActive: {
    color: '#B91C1C',
  },
  primaryToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  primaryToggleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
    flex: 1,
  },
  saveContactButton: {
    marginTop: 6,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveContactButtonDisabled: {
    opacity: 0.65,
  },
  saveContactButtonText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },
});

export default EmergencyContactScreen;
