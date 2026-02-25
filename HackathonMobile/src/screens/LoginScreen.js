import React, { useEffect, useRef, useState } from 'react';
import { Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Animated } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AuthForm from '../components/AuthForm';
import { postWithApiFallback } from '../config/httpClient';
import { theme } from '../theme/theme';

function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const moveAnim = useRef(new Animated.Value(22)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 550,
        useNativeDriver: true,
      }),
      Animated.timing(moveAnim, {
        toValue: 0,
        duration: 550,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, moveAnim]);

  const onChange = (key, value) => {
    setError('');
    if (key === 'email') setEmail(value);
    if (key === 'password') setPassword(value);
  };

  const onLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Please enter email and password.');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await postWithApiFallback('/api/auth/login', {
        email: email.trim(),
        password,
      });

      const token = response?.data?.token;
      if (!token) {
        throw new Error('Token missing in login response');
      }

      await AsyncStorage.setItem('token', token);
      const userName = response?.data?.user?.name || 'User';

      navigation.replace('Home', { name: userName });
    } catch (apiError) {
      const isBackendReachabilityError =
        apiError?.message?.toLowerCase?.().includes('unable to reach backend') ||
        apiError?.message?.toLowerCase?.().includes('network error');

      const message =
        (isBackendReachabilityError && 'Cannot connect to backend. Check server and device network settings.') ||
        apiError?.response?.data?.message ||
        apiError?.response?.data?.error ||
        apiError?.message ||
        'Login failed. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <LinearGradient colors={['#1B86D4', '#0D5BA8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
          <Text style={styles.headerTitle}>Welcome Back</Text>
          <Text style={styles.headerSubtitle}>Sign in to your healthcare account</Text>
        </LinearGradient>

        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: moveAnim }] }}>
          <AuthForm
            title="Login"
            fields={[
              {
                key: 'email',
                placeholder: 'Email address',
                value: email,
                icon: 'mail-outline',
                keyboardType: 'email-address',
              },
              {
                key: 'password',
                placeholder: 'Password',
                value: password,
                icon: 'lock-closed-outline',
                secure: true,
              },
            ]}
            onChange={onChange}
            onSubmit={onLogin}
            buttonText="Login"
            loading={loading}
            error={error}
            footerText="Don’t have an account?"
            footerActionText="Signup"
            onFooterAction={() => navigation.replace('Signup')}
          />
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingBottom: 30,
  },
  header: {
    minHeight: 280,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 30,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    marginBottom: 12,
    letterSpacing: 0.4,
  },
  headerSubtitle: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
    maxWidth: 300,
    letterSpacing: 0.2,
  },
});

export default LoginScreen;
