import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from '@react-native-vector-icons/ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { getWithApiFallback, putWithApiFallback } from '../config/httpClient';
import { theme } from '../theme/theme';

function ProfileScreen({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getWithApiFallback('/api/user/profile', { useAuth: true });
      const user = response?.data || {};
      setName(user.name || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');
    } catch (apiError) {
      if (apiError?.response?.status === 401) {
        navigation.replace('Login');
        return;
      }
      setError(apiError?.response?.data?.message || 'Unable to load profile');
    } finally {
      setLoading(false);
    }
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  const updateProfile = async () => {
    try {
      setSaving(true);
      setError('');
      setSuccess('');

      await putWithApiFallback('/api/user/update', { name: name.trim(), phone: phone.trim() }, { useAuth: true });
      setSuccess('Profile updated successfully.');
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Profile update failed');
    } finally {
      setSaving(false);
    }
  };

  const logout = async () => {
    await AsyncStorage.removeItem('token');
    navigation.replace('Login');
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1B86D4', '#0D5BA8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" color="#fff" size={21} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
      </LinearGradient>

      <View style={styles.card}>
        {loading ? (
          <ActivityIndicator color={theme.colors.primary} />
        ) : (
          <>
            <Text style={styles.label}>Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Full name"
              placeholderTextColor="#9AA2C5"
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>Email</Text>
            <TextInput
              style={[styles.input, styles.disabledInput]}
              editable={false}
              value={email}
            />

            <Text style={styles.label}>Phone</Text>
            <TextInput
              style={styles.input}
              placeholder="Phone"
              placeholderTextColor="#9AA2C5"
              value={phone}
              onChangeText={setPhone}
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {success ? <Text style={styles.successText}>{success}</Text> : null}

            <TouchableOpacity style={styles.saveButton} onPress={updateProfile} disabled={saving}>
              {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Save Changes</Text>}
            </TouchableOpacity>

            {/* Menu Section */}
            <View style={styles.menuSection}>
              <Text style={styles.menuTitle}>Health & Emergency</Text>
              
              <TouchableOpacity 
                style={styles.menuItem}
                onPress={() => navigation.navigate('EmergencyContact')}
              >
                <View style={styles.menuIconBg}>
                  <Ionicons name="alert-circle" size={20} color="#EF4444" />
                </View>
                <View style={styles.menuItemContent}>
                  <Text style={styles.menuItemText}>Emergency Contacts</Text>
                  <Text style={styles.menuItemSubtext}>Manage emergency numbers</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#6B7F95" />
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.menuItem}
                onPress={() => navigation.navigate('HealthAlerts')}
              >
                <View style={styles.menuIconBgOrange}>
                  <Ionicons name="notifications" size={20} color="#F59E0B" />
                </View>
                <View style={styles.menuItemContent}>
                  <Text style={styles.menuItemText}>Health Alerts</Text>
                  <Text style={styles.menuItemSubtext}>Manage health notifications</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#6B7F95" />
              </TouchableOpacity>
            </View>

            {/* Help & Support Section */}
            <View style={styles.menuSection}>
              <Text style={styles.menuTitle}>Help & Support</Text>
              
              <TouchableOpacity 
                style={styles.menuItem}
                onPress={() => navigation.navigate('FAQs')}
              >
                <View style={styles.menuIconBgBlue}>
                  <Ionicons name="help-circle" size={20} color="#1B86D4" />
                </View>
                <View style={styles.menuItemContent}>
                  <Text style={styles.menuItemText}>FAQs</Text>
                  <Text style={styles.menuItemSubtext}>Frequently asked questions</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#6B7F95" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.logoutButton} onPress={logout}>
              <Ionicons name="log-out-outline" size={18} color={theme.colors.danger} />
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.faqBottomButton}
              onPress={() => navigation.navigate('FAQs')}
            >
              <Ionicons name="help-circle" size={18} color="#FFFFFF" />
              <Text style={styles.faqBottomButtonText}>About Medical Care</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    paddingTop: 60,
    paddingHorizontal: 18,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 10,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { color: '#FFF', fontSize: 24, fontWeight: '900' },
  card: {
    margin: 16,
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#1B2B3F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  label: {
    color: '#1B2B3F',
    fontWeight: '900',
    fontSize: 16,
    marginBottom: 8,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E4F0',
    backgroundColor: '#F8F9FF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    height: 54,
    color: '#1B2B3F',
    fontSize: 15,
  },
  disabledInput: {
    color: '#6B7F95',
  },
  saveButton: {
    marginTop: 16,
    height: 54,
    borderRadius: 14,
    backgroundColor: '#1B86D4',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#1B86D4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  saveButtonText: { color: '#FFF', fontWeight: '900', fontSize: 16, letterSpacing: 0.5 },
  
  // Menu Section
  menuSection: {
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#E8EEF5',
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 12,
    letterSpacing: 0.3,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 8,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
  },
  menuIconBg: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuItemContent: {
    flex: 1,
  },
  menuItemText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1B2B3F',
  },
  menuItemSubtext: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7F95',
    marginTop: 2,
  },
  menuIconBgOrange: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuIconBgBlue: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(27, 134, 212, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  
  logoutButton: {
    marginTop: 14,
    height: 50,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  logoutText: { color: '#DC2626', fontWeight: '900', fontSize: 16, marginLeft: 8, letterSpacing: 0.5 },
  faqBottomButton: {
    marginTop: 12,
    height: 50,
    borderRadius: 14,
    backgroundColor: '#1B86D4',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    shadowColor: '#1B86D4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  faqBottomButtonText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 16,
    marginLeft: 8,
    letterSpacing: 0.5,
  },
  errorText: { color: '#DC2626', marginTop: 10, fontWeight: '700', fontSize: 14 },
  successText: { color: '#10B981', marginTop: 10, fontWeight: '700', fontSize: 14 },
});

export default ProfileScreen;
