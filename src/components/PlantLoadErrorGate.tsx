import React, { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useDialog } from '../contexts/DialogContext';
import { useLanguage } from '../contexts/LanguageContext';
import { usePlants } from '../contexts/PlantContext';
import { useTheme } from '../hooks/useTheme';
import { spacing } from '../constants/designTokens';
import { AppText, Button } from './ui';

/**
 * Ersetzt die App durch eine Fehlerseite, solange der Pflanzenbestand nicht geladen werden
 * konnte. Sonst sähe der Nutzer eine leere Liste und Änderungen gingen verloren (#388).
 */
export const PlantLoadErrorGate: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { loadError, reload, resetToDefaults } = usePlants();
  const { language } = useLanguage();
  const { theme } = useTheme();
  const { alert } = useDialog();
  const isDe = language === 'de';

  if (!loadError) return <>{children}</>;

  const corrupted = loadError === 'corrupted';

  const confirmReset = () =>
    alert(
      isDe ? 'Neu starten?' : 'Start over?',
      isDe
        ? 'Die App beginnt mit den Standardpflanzen. Danach kannst du eine exportierte Sicherung importieren.'
        : 'The app starts with the default plants. You can then import an exported backup.',
      [
        { text: isDe ? 'Abbrechen' : 'Cancel', style: 'cancel' },
        {
          text: isDe ? 'Neu starten' : 'Start over',
          style: 'destructive',
          onPress: resetToDefaults,
        },
      ]
    );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <AppText variant="h2" style={styles.centered}>
        {isDe ? 'Deine Pflanzen konnten nicht geladen werden' : 'Your plants could not be loaded'}
      </AppText>
      <AppText style={styles.centered}>
        {corrupted
          ? isDe
            ? 'Die gespeicherten Daten sind beschädigt. Es wurde nichts überschrieben.'
            : 'The stored data is damaged. Nothing has been overwritten.'
          : isDe
            ? 'Der Gerätespeicher war nicht lesbar. Es wurde nichts überschrieben.'
            : 'The device storage could not be read. Nothing has been overwritten.'}
      </AppText>
      <Button
        testID="plant-load-retry"
        label={isDe ? 'Erneut versuchen' : 'Try again'}
        onPress={reload}
      />
      {corrupted && (
        <Button
          testID="plant-load-reset"
          variant="secondary"
          label={isDe ? 'Mit Standardpflanzen neu starten' : 'Start over with default plants'}
          onPress={confirmReset}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.lg,
  },
  centered: {
    textAlign: 'center',
  },
});
