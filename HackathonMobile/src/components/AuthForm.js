import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import { theme } from '../theme/theme';

function AuthForm({
  title,
  fields,
  onChange,
  onSubmit,
  buttonText,
  loading,
  error,
  footerText,
  footerActionText,
  onFooterAction,
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>

      {fields.map(field => (
        <View style={styles.inputWrapper} key={field.key}>
          <Ionicons name={field.icon} size={18} color={theme.colors.primary} style={styles.icon} />
          <TextInput
            placeholder={field.placeholder}
            value={field.value}
            onChangeText={text => onChange(field.key, text)}
            secureTextEntry={field.secure}
            keyboardType={field.keyboardType || 'default'}
            autoCapitalize={field.autoCapitalize || 'none'}
            autoCorrect={false}
            style={styles.input}
            placeholderTextColor="#95A0C5"
          />
        </View>
      ))}

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <TouchableOpacity
        style={[styles.submitButton, loading && styles.submitButtonDisabled]}
        onPress={onSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.submitButtonText}>{buttonText}</Text>
        )}
      </TouchableOpacity>

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>{footerText} </Text>
        <TouchableOpacity onPress={onFooterAction}>
          <Text style={styles.footerAction}>{footerActionText}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    marginHorizontal: 16,
    marginTop: -50,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: '#1B2B3F',
    marginBottom: 20,
    letterSpacing: 0.4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F7FB',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E0E6F0',
    marginBottom: 14,
    paddingHorizontal: 14,
    height: 54,
  },
  icon: {
    marginRight: 10,
    color: '#1B86D4',
  },
  input: {
    flex: 1,
    color: '#1B2B3F',
    fontSize: 15,
    fontWeight: '600',
  },
  errorText: {
    color: '#DC2626',
    marginBottom: 12,
    fontSize: 13,
    fontWeight: '700',
  },
  submitButton: {
    backgroundColor: '#1B86D4',
    borderRadius: 14,
    height: 54,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#1B86D4',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  footerRow: {
    marginTop: 18,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    color: '#6B7F95',
    fontSize: 14,
    fontWeight: '600',
  },
  footerAction: {
    color: '#1B86D4',
    fontSize: 14,
    fontWeight: '900',
  },
});

export default AuthForm;