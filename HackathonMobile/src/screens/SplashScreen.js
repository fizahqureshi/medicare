import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from '@react-native-vector-icons/ionicons';
import { theme } from '../theme/theme';

function SplashScreen({ navigation }) {
  const scale = useRef(new Animated.Value(0.8)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(24)).current;
  const [buttonsEnabled, setButtonsEnabled] = useState(false);

  useEffect(() => {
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
    setTimeout(() => {
      setButtonsEnabled(true);
    }, 900);

    // Check token to determine if already logged in
    const checkAuth = async () => {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        // Auto-navigate to Home after 5 seconds
        setTimeout(() => {
          navigation.replace('Home');
        }, 5000);
      }
    };

    checkAuth();
  }, [navigation, opacity, scale, translateY]);

  return (
    <View style={styles.container}>
      {/* Light blue gradient background */}
      <LinearGradient colors={['#E8F4F8', '#D4E8F0']} style={styles.gradientBg} />

      <Animated.View
        style={[
          styles.content,
          {
            opacity,
            transform: [{ scale }, { translateY }],
          },
        ]}
      >
        {/* Icon Circle */}
        <View style={styles.iconCircle}>
          <View style={styles.innerCircle}>
            <Ionicons name="medkit" size={56} color={theme.colors.primary} />
          </View>
        </View>

        {/* Title */}
        <Text style={styles.title}>Your Health,{'\n'}Simplified</Text>

        {/* Subtitle */}
        <Text style={styles.subtitle}>Manage appointments and track your health in one place</Text>

        {/* Buttons */}
        <TouchableOpacity
          style={[styles.primaryButton, !buttonsEnabled && styles.buttonDisabled]}
          onPress={() => navigation.replace('Signup')}
          disabled={!buttonsEnabled}
        >
          <Text style={styles.primaryButtonText}>Create Your Account</Text>
        </TouchableOpacity>

        <View style={styles.signInRow}>
          <Text style={styles.signInText}>Already have an account?{' '}</Text>
          <TouchableOpacity 
            onPress={() => navigation.replace('Login')}
            disabled={!buttonsEnabled}
          >
            <Text style={[styles.signInLink, !buttonsEnabled && styles.signInLinkDisabled]}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E8F4F8',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  gradientBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  innerCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#2C3A4B',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 40,
  },
  subtitle: {
    fontSize: 15,
    color: '#6B7F95',
    textAlign: 'center',
    marginBottom: 36,
    lineHeight: 22,
    fontWeight: '600',
    maxWidth: 300,
  },
  primaryButton: {
    width: '100%',
    height: 52,
    borderRadius: 26,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: theme.colors.primary,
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
  signInRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signInText: {
    fontSize: 14,
    color: '#6B7F95',
    fontWeight: '600',
  },
  signInLink: {
    fontSize: 14,
    color: theme.colors.primary,
    fontWeight: '800',
  },
  signInLinkDisabled: {
    opacity: 0.5,
  },
});

export default SplashScreen;
