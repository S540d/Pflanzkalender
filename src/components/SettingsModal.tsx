import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  ScrollView,
  Modal,
  Platform,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { sharePlants, importFromJson } from '../services/templateService';
import { useLanguage, PICKER_LANGUAGES } from '../contexts/LanguageContext';
import { useDialog } from '../contexts/DialogContext';
import { useGardenOffset } from '../contexts/GardenOffsetContext';
import {
  CLIMATE_PRESETS,
  GARDEN_OFFSET_OPTIONS,
  gardenOffsetLabelKey,
} from '../utils/gardenOffset';
import { usePlants } from '../contexts/PlantContext';
import {
  getCrashReportingOptIn,
  isCrashReportingAvailable,
  setCrashReportingOptIn,
} from '../services/SentryService';
import packageJson from '../../package.json';
import { Button, Card, Icon } from './ui';
import { radius, spacing } from '../constants/designTokens';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

const APP_VERSION = packageJson.version;

/**
 * Zentrales Impressum für alle Projekte unter s540d.github.io (nicht
 * projektlokal) — siehe project-templates/dev-standards/about-section.md,
 * Issue #150.
 */
const IMPRESSUM_URL = 'https://s540d.github.io/impressum.html';
const PRIVACY_POLICY_URL = 'https://s540d.github.io/Pflanzkalender/privacy.html';
const GITHUB_REPO_URL = 'https://github.com/S540d/Pflanzkalender';
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.s540d.pflanzkalender';
const GITHUB_ISSUES_URL = 'https://github.com/S540d/Pflanzkalender/issues';

export const SettingsModal: React.FC<SettingsModalProps> = ({ visible, onClose }) => {
  const { theme, themeMode, setThemeMode } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const { alert } = useDialog();
  const { offset: gardenOffset, setOffset: setGardenOffset } = useGardenOffset();
  const { plants, replacePlants, appendPlants } = usePlants();
  const crashReportingAvailable = isCrashReportingAvailable();
  const [crashReporting, setCrashReporting] = useState(false);

  useEffect(() => {
    if (crashReportingAvailable) void getCrashReportingOptIn().then(setCrashReporting);
  }, [crashReportingAvailable]);

  const chooseCrashReporting = (enabled: boolean) => {
    setCrashReporting(enabled);
    void setCrashReportingOptIn(enabled);
  };

  const handleExport = async () => {
    try {
      await sharePlants(plants);
      if (Platform.OS !== 'web') {
        alert(t('settings.successTitle') as string, t('settings.exportSuccess') as string);
      }
    } catch (error) {
      alert(t('template.errorTitle') as string, t('settings.exportError') as string);
      console.error('Export error:', error);
    }
  };

  const handleImport = () => {
    if (Platform.OS !== 'web') {
      alert(t('settings.importData') as string, t('settings.importWebOnly') as string);
      return;
    }
    // platform-safe: document only available in web context
    if (typeof document === 'undefined') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async (e: Event) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const imported = importFromJson(text);
        const normalised = imported.map((p) => ({ ...p, isDefault: false }));
        const msg = (t('settings.importConfirmMessage') as string).replace(
          '{count}',
          String(normalised.length)
        );
        alert(t('settings.importConfirmTitle') as string, msg, [
          { text: t('settings.importConfirmCancel') as string, style: 'cancel' },
          {
            text: t('settings.importConfirmAppend') as string,
            onPress: () => {
              appendPlants(normalised);
              const successMsg = (t('settings.importSuccess') as string).replace(
                '{count}',
                String(normalised.length)
              );
              alert(t('settings.successTitle') as string, successMsg);
            },
          },
          {
            text: t('settings.importConfirmOk') as string,
            onPress: () => {
              replacePlants(normalised);
              const successMsg = (t('settings.importSuccess') as string).replace(
                '{count}',
                String(normalised.length)
              );
              alert(t('settings.successTitle') as string, successMsg);
            },
          },
        ]);
      } catch (error) {
        alert(t('settings.importData') as string, t('settings.importError') as string);
        console.error('Import error:', error);
      }
      (e.target as HTMLInputElement).value = '';
    };
    input.click();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : undefined}
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Header */}
        <View
          style={[
            styles.header,
            { backgroundColor: theme.surfaceElevated, borderBottomColor: theme.border },
          ]}
        >
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            {t('settings.settings') as string}
          </Text>
          <TouchableOpacity
            onPress={onClose}
            style={[styles.closeButton, { backgroundColor: theme.surface }]}
            accessibilityRole="button"
            accessibilityLabel={t('settings.close') as string}
          >
            <Text style={{ color: theme.primary, fontSize: 14, fontWeight: '700' }}>
              {t('settings.close') as string}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
          {/* Appearance Settings - Dark/System Only */}
          <Card elevation={1} padding={spacing.lg} style={styles.card}>
            <View style={styles.sectionTitleRow}>
              <Icon name="theme" size={16} color={theme.primary} />
              <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
                {t('settings.appearance') as string}
              </Text>
            </View>
            <View style={styles.themeToggleContainer}>
              <TouchableOpacity
                style={[
                  styles.themeButton,
                  {
                    backgroundColor: themeMode === 'dark' ? theme.primary : theme.surface,
                    borderColor: theme.border,
                    flex: 1,
                  },
                ]}
                onPress={() => setThemeMode('dark')}
              >
                <Text
                  style={[
                    styles.themeButtonText,
                    { color: themeMode === 'dark' ? theme.onPrimary : theme.text },
                  ]}
                >
                  {t('settings.dark') as string}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.themeButton,
                  {
                    backgroundColor: themeMode === 'system' ? theme.primary : theme.surface,
                    borderColor: theme.border,
                    flex: 1,
                  },
                ]}
                onPress={() => setThemeMode('system')}
              >
                <Text
                  style={[
                    styles.themeButtonText,
                    { color: themeMode === 'system' ? theme.onPrimary : theme.text },
                  ]}
                >
                  {t('settings.system') as string}
                </Text>
              </TouchableOpacity>
            </View>
          </Card>

          {/* Language Settings */}
          <Card elevation={1} padding={spacing.lg} style={styles.card}>
            <View style={styles.sectionTitleRow}>
              <Icon name="language" size={16} color={theme.primary} />
              <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
                {t('settings.languageSection') as string}
              </Text>
            </View>
            <View style={styles.languageGrid}>
              {PICKER_LANGUAGES.map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.langButton,
                    {
                      backgroundColor: language === lang.code ? theme.primary : theme.surface,
                      borderColor: language === lang.code ? theme.primary : theme.border,
                    },
                  ]}
                  onPress={() => setLanguage(lang.code)}
                >
                  <Text
                    style={[
                      styles.themeButtonText,
                      { color: language === lang.code ? theme.onPrimary : theme.text },
                    ]}
                  >
                    {lang.nativeLabel}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>

          {/* Garden offset (display only) */}
          <Card elevation={1} padding={spacing.lg} style={styles.card}>
            <View style={styles.sectionTitleRow}>
              <Icon name="location" size={16} color={theme.primary} />
              <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
                {t('settings.gardenSection') as string}
              </Text>
            </View>
            <Text style={[styles.infoText, { color: theme.textSecondary }]}>
              {t('settings.gardenHint') as string}
            </Text>
            <Text style={[styles.infoText, { color: theme.textSecondary }]}>
              {t('settings.climateHint') as string}
            </Text>
            <View style={styles.languageGrid}>
              {CLIMATE_PRESETS.map(({ key, offset }) => (
                <TouchableOpacity
                  key={key}
                  testID={`climate-preset-${key}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: gardenOffset === offset }}
                  style={[
                    styles.langButton,
                    {
                      backgroundColor: gardenOffset === offset ? theme.primary : theme.surface,
                      borderColor: gardenOffset === offset ? theme.primary : theme.border,
                    },
                  ]}
                  onPress={() => setGardenOffset(offset)}
                >
                  <Text
                    style={[
                      styles.themeButtonText,
                      { color: gardenOffset === offset ? theme.onPrimary : theme.text },
                    ]}
                  >
                    {t(`settings.climate.${key}`) as string}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={[styles.languageGrid, { marginTop: spacing.sm }]}>
              {GARDEN_OFFSET_OPTIONS.map((value) => (
                <TouchableOpacity
                  key={value}
                  testID={`garden-offset-${value}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: gardenOffset === value }}
                  style={[
                    styles.langButton,
                    {
                      backgroundColor: gardenOffset === value ? theme.primary : theme.surface,
                      borderColor: gardenOffset === value ? theme.primary : theme.border,
                    },
                  ]}
                  onPress={() => setGardenOffset(value)}
                >
                  <Text
                    style={[
                      styles.themeButtonText,
                      { color: gardenOffset === value ? theme.onPrimary : theme.text },
                    ]}
                  >
                    {t(gardenOffsetLabelKey(value)) as string}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>

          {/* Crash reporting opt-in (nur sichtbar, wenn der Build einen Sentry-DSN hat) */}
          {crashReportingAvailable && (
            <Card elevation={1} padding={spacing.lg} style={styles.card}>
              <View style={styles.sectionTitleRow}>
                <Icon name="share" size={16} color={theme.primary} />
                <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
                  {t('settings.crashSection') as string}
                </Text>
              </View>
              <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                {t('settings.crashHint') as string}
              </Text>
              <View style={styles.themeToggleContainer}>
                {[true, false].map((value) => (
                  <TouchableOpacity
                    key={String(value)}
                    testID={`crash-reporting-${value ? 'on' : 'off'}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: crashReporting === value }}
                    style={[
                      styles.themeButton,
                      {
                        backgroundColor: crashReporting === value ? theme.primary : theme.surface,
                        borderColor: theme.border,
                        flex: 1,
                      },
                    ]}
                    onPress={() => chooseCrashReporting(value)}
                  >
                    <Text
                      style={[
                        styles.themeButtonText,
                        { color: crashReporting === value ? theme.onPrimary : theme.text },
                      ]}
                    >
                      {t(value ? 'settings.crashOn' : 'settings.crashOff') as string}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>
          )}

          {/* Export / Import Section */}
          <Card elevation={1} padding={spacing.lg} style={styles.card}>
            <View style={styles.sectionTitleRow}>
              <Icon name="share" size={16} color={theme.primary} />
              <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
                {t('settings.exportSection') as string}
              </Text>
            </View>
            <Button
              label={t('settings.exportData') as string}
              icon="download"
              fullWidth
              onPress={handleExport}
              style={styles.dataButton}
            />
            <Text style={[styles.sectionTitle, styles.importTitle, { color: theme.textSecondary }]}>
              {t('settings.importSection') as string}
            </Text>
            <Button
              label={t('settings.importData') as string}
              icon="upload"
              variant="secondary"
              fullWidth
              onPress={handleImport}
            />
          </Card>

          {/* Feedback and Support in One Row */}
          <View style={[styles.section, styles.sectionRow]}>
            <TouchableOpacity
              style={styles.linkItemFlex}
              onPress={() => {
                Linking.openURL(GITHUB_ISSUES_URL);
              }}
            >
              <Text style={[styles.linkText, { color: theme.primary }]}>
                {t('settings.feedbackLink') as string}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.linkItemFlex}
              onPress={() => Linking.openURL('https://ko-fi.com/devsven')}
            >
              <Text style={[styles.linkText, { color: theme.primary }]}>
                {t('settings.supportLink') as string}
              </Text>
            </TouchableOpacity>
          </View>

          {/* About */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
              {t('settings.about2') as string}
            </Text>
            <Text style={[styles.infoText, { color: theme.textSecondary }]}>
              {t('settings.versionLabel') as string} {APP_VERSION}
            </Text>
            <TouchableOpacity
              style={styles.aboutLinkItem}
              onPress={() => Linking.openURL(IMPRESSUM_URL)}
            >
              <Text style={[styles.linkText, { color: theme.primary }]}>
                {t('settings.impressumLink') as string}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.aboutLinkItem}
              onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
            >
              <Text style={[styles.linkText, { color: theme.primary }]}>
                {t('settings.privacyPolicyLink') as string}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.aboutLinkItem}
              onPress={() => Linking.openURL(GITHUB_REPO_URL)}
            >
              <Text style={[styles.linkText, { color: theme.primary }]}>
                {t('settings.sourceCodeLink') as string}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.aboutLinkItem}
              onPress={() => Linking.openURL(PLAY_STORE_URL)}
            >
              <Text style={[styles.linkText, { color: theme.primary }]}>
                {t('settings.playStoreLink') as string}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  closeButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    gap: spacing.md,
  },

  card: {
    marginBottom: 0,
  },

  section: {
    paddingVertical: 12,
  },

  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 0,
  },

  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 12,
  },

  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  themeToggleContainer: {
    flexDirection: 'row',
    gap: 8,
  },

  themeButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },

  themeButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },

  languageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  langButton: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },

  dataButton: {
    marginBottom: spacing.md,
  },
  importTitle: {
    marginBottom: spacing.sm,
  },

  linkText: {
    fontSize: 14,
    fontWeight: '600',
    paddingVertical: 12,
  },

  linkItemFlex: {
    flex: 1,
    paddingHorizontal: 8,
    alignItems: 'center',
  },

  aboutLinkItem: {
    marginTop: 4,
  },

  infoText: {
    fontSize: 13,
    marginTop: 4,
  },
});
