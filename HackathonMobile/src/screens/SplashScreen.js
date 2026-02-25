import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from '@react-native-vector-icons/ionicons';
import { getWithApiFallback } from '../config/httpClient';
import { theme } from '../theme/theme';

function SplashScreen({ navigation }) {
  const scale = useRef(new Animated.Value(0.8)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(24)).current;
  const [buttonsEnabled, setButtonsEnabled] = useState(false);

  useEffect(() => {
    let isActive = true;

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 850,
        easing: Easing.out(Easing.back(1.4)),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 850,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    // Enable buttons after animation completes
    const enableButtonsTimeout = setTimeout(() => {
      if (isActive) {
        setButtonsEnabled(true);
      }
    }, 900);

    // Check token and validate session before auto-navigation
    const checkAuth = async () => {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        try {
          await getWithApiFallback('/api/user/profile', { useAuth: true });
          if (isActive) {
            navigation.replace('Home');
          }
        } catch (apiError) {
          await AsyncStorage.removeItem('token');
        }
      }
    };

    checkAuth();

    return () => {
      isActive = false;
      clearTimeout(enableButtonsTimeout);
    };
  }, [navigation, opacity, scale, translateY]);

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#E8F4F8', '#D4E8F0']} style={styles.gradientBg} />
      <View style={styles.topGlow} />
      <View style={styles.bottomGlow} />

      <Animated.View
        style={[
          styles.content,
          {
            opacity,
            transform: [{ scale }, { translateY }],
          },
        ]}
      >
        <Text style={styles.brand}>CARESYNC</Text>

        <View style={styles.heroCard}>
          <LinearGradient colors={['#1B86D4', '#0D5BA8']} style={styles.iconCircle}>
            <Ionicons name="medkit" size={40} color="#FFFFFF" />
          </LinearGradient>

          <Text style={styles.title}>Your Health,{"\n"}Simplified</Text>

          <Text style={styles.subtitle}>Manage appointments and track your health in one place</Text>

          <TouchableOpacity
            style={[styles.primaryButton, !buttonsEnabled && styles.buttonDisabled]}
            onPress={() => navigation.replace('Signup')}
            disabled={!buttonsEnabled}
          >
            <Text style={styles.primaryButtonText}>Create Your Account</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.secondaryButton, !buttonsEnabled && styles.buttonDisabled]}
            onPress={() => navigation.replace('Login')}
            disabled={!buttonsEnabled}
          >
            <Text style={styles.secondaryButtonText}>Sign In</Text>
          </TouchableOpacity>

          <Text style={styles.footerHint}>Secure access to records, reminders, and consultations</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  gradientBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  topGlow: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(27,134,212,0.14)',
    top: -80,
    right: -70,
  },
  bottomGlow: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(13,91,168,0.14)',
    bottom: -90,
    left: -70,
  },
  content: {
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 26,
  },
  brand: {
    marginBottom: 18,
    color: '#1B86D4',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 2.2,
  },
  heroCard: {
    width: '100%',
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.xl,
    paddingHorizontal: 24,
    paddingVertical: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 22,
    elevation: 8,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#1B86D4',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.32,
    shadowRadius: 14,
    elevation: 5,
  },
  title: {
    fontSize: 34,
    fontWeight: '900',
    color: theme.colors.textPrimary,
    textAlign: 'center',
    marginBottom: 10,
    lineHeight: 42,
  },
  subtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: 28,
    lineHeight: 21,
    fontWeight: '600',
    maxWidth: 290,
  },
  primaryButton: {
    width: '100%',
    height: 54,
    borderRadius: theme.radius.lg,
    backgroundColor: '#1B86D4',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#1B86D4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  secondaryButton: {
    width: '100%',
    height: 52,
    borderRadius: theme.radius.lg,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  secondaryButtonText: {
    fontSize: 15,
    color: '#1B86D4',
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  footerHint: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default SplashScreen;
