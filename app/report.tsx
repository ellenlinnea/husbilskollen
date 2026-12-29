import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { useMunicipalities } from '@/context/MunicipalitiesContext';
import type { AppLanguage } from '@/i18n';
import { submitChangeReport } from '@/services/reportStore';
import type { ChangeReportCategory } from '@/services/supabase';

const CATEGORIES: ChangeReportCategory[] = [
  'new_ban',
  'lifted_ban',
  'new_zone',
  'wrong_info',
  'other',
];

/**
 * Enkel modal där användare kan tipsa om nya skyltar eller ändrade kommunala regler.
 * Sparas lokalt i utkö om mobilen saknar täckning eller databasen inte är inkopplad ännu.
 */
export default function ReportChangeScreen() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme];
  const { getByCode } = useMunicipalities();

  const lang: AppLanguage = i18n.language?.startsWith('en') ? 'en' : 'sv';
  const municipality = code ? getByCode(code) : undefined;

  const [category, setCategory] = useState<ChangeReportCategory>('new_ban');
  const [description, setDescription] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deliveryStatus, setDeliveryStatus] = useState<
    'sent_to_cloud' | 'queued_locally' | null
  >(null);

  const handleSubmit = async () => {
    const trimmed = description.trim();
    if (trimmed.length < 5) {
      setErrorMessage(t('report.validationTooShort'));
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);

    const result = await submitChangeReport({
      municipalityCode: municipality?.code ?? code ?? '0000',
      municipalityName: municipality?.name ?? t('report.unknownMunicipality'),
      category,
      description: trimmed,
      sourceUrl: sourceUrl.trim() || undefined,
      appLanguage: lang,
    });

    setSubmitting(false);
    setDeliveryStatus(result.delivery);
  };

  if (deliveryStatus) {
    return (
      <View style={[styles.doneContainer, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: t('report.title') }} />
        <View
          style={[
            styles.doneCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}>
          <View style={[styles.doneIconBox, { backgroundColor: theme.statusStandardBg }]}>
            <SymbolView
              name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }}
              tintColor={theme.statusStandard}
              size={38}
            />
          </View>
          <Text style={[styles.doneTitle, { color: theme.text }]}>
            {t('report.thanksTitle')}
          </Text>
          <Text style={[styles.doneBody, { color: theme.textMuted }]}>
            {deliveryStatus === 'sent_to_cloud'
              ? t('report.sentCloudBody')
              : t('report.queuedOfflineBody')}
          </Text>

          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: theme.tint, opacity: pressed ? 0.85 : 1 },
            ]}>
            <Text style={styles.primaryButtonText}>{t('report.doneButton')}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.screen, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: t('report.title') }} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        {/* Vilken kommun tipset gäller */}
        <View
          style={[
            styles.contextCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}>
          <Text style={[styles.contextLabel, { color: theme.textMuted }]}>
            {t('report.municipalityLabel')}
          </Text>
          <Text style={[styles.contextName, { color: theme.text }]}>
            {municipality
              ? `${municipality.name} (${municipality.county})`
              : t('report.unknownMunicipality')}
          </Text>
        </View>

        {/* Val av typ av ändring */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: theme.text }]}>
            {t('report.categoryLabel')}
          </Text>
          <View style={styles.chipWrap}>
            {CATEGORIES.map((item) => {
              const isActive = category === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setCategory(item)}
                  style={[
                    styles.categoryChip,
                    {
                      backgroundColor: isActive ? theme.tint : theme.card,
                      borderColor: isActive ? theme.tint : theme.border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.categoryChipText,
                      { color: isActive ? '#FFFFFF' : theme.text },
                    ]}>
                    {t(`report.categories.${item}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Kort beskrivning */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: theme.text }]}>
            {t('report.descriptionLabel')}
          </Text>
          <TextInput
            value={description}
            onChangeText={(text) => {
              setDescription(text);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder={t('report.descriptionPlaceholder')}
            placeholderTextColor={theme.textMuted}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            style={[
              styles.textArea,
              {
                backgroundColor: theme.card,
                borderColor: errorMessage ? theme.statusStrict : theme.border,
                color: theme.text,
              },
            ]}
          />
          {errorMessage && (
            <Text style={[styles.errorText, { color: theme.statusStrict }]}>
              {errorMessage}
            </Text>
          )}
        </View>

        {/* Valfri länk till källa */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: theme.text }]}>
            {t('report.sourceUrlLabel')}
          </Text>
          <TextInput
            value={sourceUrl}
            onChangeText={setSourceUrl}
            placeholder="https://..."
            placeholderTextColor={theme.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            style={[
              styles.input,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
          />
        </View>

        <Pressable
          onPress={() => void handleSubmit()}
          disabled={submitting}
          style={({ pressed }) => [
            styles.primaryButton,
            { backgroundColor: theme.tint, opacity: pressed || submitting ? 0.85 : 1 },
          ]}>
          {submitting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <SymbolView
              name={{ ios: 'paperplane.fill', android: 'send', web: 'send' }}
              tintColor="#FFFFFF"
              size={18}
            />
          )}
          <Text style={styles.primaryButtonText}>{t('report.submitButton')}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 18,
  },
  contextCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 4,
  },
  contextLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  contextName: {
    fontSize: 18,
    fontWeight: '700',
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  textArea: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    fontSize: 16,
    minHeight: 120,
    lineHeight: 22,
  },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    paddingVertical: 15,
    paddingHorizontal: 18,
    marginTop: 4,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  doneContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  doneCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 14,
  },
  doneIconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneTitle: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  doneBody: {
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
  },
});
