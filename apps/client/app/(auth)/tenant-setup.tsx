import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { createTenant } from '../../src/services/auth-service';
import { useTranslation } from 'react-i18next';

export default function TenantSetupScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [companyName, setCompanyName] = useState('');
  const [slug, setSlug] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const slugify = (name: string): string => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleNameChange = (name: string) => {
    setCompanyName(name);
    setSlug(slugify(name));
  };

  const handleCreate = async () => {
    if (!companyName.trim() || !slug.trim() || !ownerName.trim()) {
      setError('All fields are required');
      return;
    }

    if (slug.length < 2) {
      setError('Company slug must be at least 2 characters');
      return;
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setError('Slug must be lowercase alphanumeric with hyphens only');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const result = await createTenant(
        companyName.trim(),
        slug.trim().toLowerCase(),
        'en',
        ownerName.trim(),
      );

      if (!result.success) {
        setError(result.error ?? 'Tenant creation failed');
        return;
      }

      // After successful creation, go to device bind
      router.replace('/(auth)/device-bind');
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('auth.tenantSetup')}</Text>

      <Text style={styles.description}>
        Set up your company workspace to get started with attendance tracking.
      </Text>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <TextInput
        style={styles.input}
        placeholder="Company Name"
        value={companyName}
        onChangeText={handleNameChange}
        autoCapitalize="words"
        editable={!isSubmitting}
      />

      <View style={styles.slugContainer}>
        <Text style={styles.slugPrefix}>attendance.app/</Text>
        <TextInput
          style={[styles.input, styles.slugInput]}
          placeholder="company-slug"
          value={slug}
          onChangeText={(text) => setSlug(slugify(text))}
          autoCapitalize="none"
          editable={!isSubmitting}
        />
      </View>

      <TextInput
        style={styles.input}
        placeholder="Your Name (Owner)"
        value={ownerName}
        onChangeText={setOwnerName}
        autoCapitalize="words"
        editable={!isSubmitting}
      />

      <TouchableOpacity
        style={[styles.button, isSubmitting && styles.buttonDisabled]}
        onPress={handleCreate}
        disabled={isSubmitting || !companyName.trim() || !slug.trim() || !ownerName.trim()}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Create Workspace</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    backgroundColor: '#F7F5F0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
    color: '#1A1A1A',
  },
  description: {
    fontSize: 14,
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1A1A1A',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    fontSize: 16,
    color: '#1A1A1A',
  },
  slugContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  slugPrefix: {
    fontSize: 14,
    color: '#666',
    marginRight: 4,
  },
  slugInput: {
    flex: 1,
    marginBottom: 0,
  },
  button: {
    backgroundColor: '#06B6D4',
    borderWidth: 2,
    borderColor: '#1A1A1A',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  errorContainer: {
    backgroundColor: '#EF4444',
    borderWidth: 2,
    borderColor: '#1A1A1A',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 14,
    textAlign: 'center',
  },
});
