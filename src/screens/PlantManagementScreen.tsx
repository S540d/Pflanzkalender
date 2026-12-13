import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useTheme } from '../hooks/useTheme';
import { usePlants } from '../contexts/PlantContext';
import { useLanguage } from '../contexts/LanguageContext';
import { AddPlantModal } from '../components/AddPlantModal';
import { EditPlantModal } from '../components/EditPlantModal';
import { Plant, PlantLocation, PlantCategory } from '../types';
import { PLANT_LOCATION_METADATA, PLANT_CATEGORY_METADATA } from '../constants/plantMetadata';
import { getPlantDisplayName, getPlantDisplayNotes } from '../constants/plantNames';
import { getPlantEmoji } from '../constants/plantEmojis';
import { getCompanions } from '../constants/companionPlanting';
import { getCropRotation } from '../constants/cropRotation';
import { CategoryFilter } from '../constants/categoryTabs';
import { CategoryTabBar } from '../components/CategoryTabBar';
import { Button, Card, Icon } from '../components/ui';
import { ScreenHeader } from '../components/ScreenHeader';
import { radius, spacing } from '../constants/designTokens';

export const PlantManagementScreen: React.FC = () => {
  const { theme } = useTheme();
  const { plants, addPlant, updatePlant, deletePlant } = usePlants();
  const { t, language } = useLanguage();
  const [showAddPlant, setShowAddPlant] = useState(false);
  const [editingPlant, setEditingPlant] = useState<Plant | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [expandedCompanions, setExpandedCompanions] = useState<Set<string>>(new Set());
  // Metadata objects only have 'de' and 'en' — all other languages fall back to 'en'
  const metaLang: 'de' | 'en' = language === 'de' ? 'de' : 'en';

  const toggleCompanions = (plantId: string) => {
    setExpandedCompanions((prev) => {
      const next = new Set(prev);
      if (next.has(plantId)) next.delete(plantId);
      else next.add(plantId);
      return next;
    });
  };

  const formatNames = (names: string[]) =>
    names.map((n) => getPlantDisplayName(n, language)).join(', ');

  // Reset filters when navigating away from this screen
  useFocusEffect(
    useCallback(() => {
      return () => {
        setSearchQuery('');
        setActiveCategory('all');
      };
    }, [])
  );

  const sortedPlants = useMemo(() => {
    return [...plants].sort((a, b) =>
      getPlantDisplayName(a.name, language).localeCompare(getPlantDisplayName(b.name, language))
    );
  }, [plants, language]);

  const filteredPlants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q && activeCategory === 'all') return sortedPlants;
    return sortedPlants.filter((plant) => {
      if (activeCategory !== 'all' && (plant.category ?? 'vegetable') !== activeCategory) {
        return false;
      }
      if (q) {
        const display = getPlantDisplayName(plant.name, language).toLowerCase();
        if (!display.includes(q) && !plant.name.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [sortedPlants, searchQuery, activeCategory, language]);

  const handleAddPlant = (
    name: string,
    notes: string,
    location?: PlantLocation,
    category?: PlantCategory
  ) => {
    addPlant({ name, notes, location, category, isDefault: false, userId: null, activities: [] });
    setShowAddPlant(false);
  };

  const handleEditPlant = (
    id: string,
    updates: Pick<Plant, 'name' | 'notes' | 'location' | 'category'>
  ) => {
    updatePlant(id, updates);
    setEditingPlant(null);
  };

  const isFiltered = searchQuery.trim().length > 0 || activeCategory !== 'all';

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScreenHeader title={t('plants.title') as string} />
      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          <TextInput
            style={[
              styles.searchInput,
              { color: theme.text, borderColor: theme.border, backgroundColor: theme.surface },
            ]}
            placeholder={t('plants.search') as string}
            placeholderTextColor={theme.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          {/* Kategorie-Filter */}
          <View style={styles.categoryBarWrap}>
            <CategoryTabBar activeCategory={activeCategory} onCategoryChange={setActiveCategory} />
          </View>

          <Button
            label={t('plants.add') as string}
            icon="add"
            size="sm"
            onPress={() => setShowAddPlant(true)}
            style={styles.addButton}
          />

          <View style={styles.plantList}>
            {filteredPlants.length === 0 ? (
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                {!isFiltered && sortedPlants.length === 0
                  ? (t('plants.empty') as string)
                  : (t('plants.noResults') as string)}
              </Text>
            ) : (
              filteredPlants.map((plant) => {
                const companions = getCompanions(plant.name);
                const rotation = getCropRotation(plant.name);
                const hasCompanions =
                  companions.good.length + companions.bad.length > 0 || rotation !== null;
                const companionsOpen = expandedCompanions.has(plant.id);
                return (
                  <Card key={plant.id} elevation={1} padding={spacing.sm} style={styles.plantItem}>
                    <View style={styles.plantInfo}>
                      <View style={styles.plantNameRow}>
                        <Text style={styles.plantEmoji}>
                          {getPlantEmoji(plant.name, plant.category)}
                        </Text>
                        <Text style={[styles.plantName, { color: theme.text }]}>
                          {getPlantDisplayName(plant.name, language)}
                        </Text>
                      </View>
                      <View style={styles.plantMeta}>
                        {plant.category && (
                          <Text style={[styles.plantMetaText, { color: theme.textSecondary }]}>
                            {PLANT_CATEGORY_METADATA[plant.category].icon}{' '}
                            {PLANT_CATEGORY_METADATA[plant.category][metaLang]}
                          </Text>
                        )}
                        {plant.location && (
                          <Text style={[styles.plantMetaText, { color: theme.textSecondary }]}>
                            {PLANT_LOCATION_METADATA[plant.location].icon}{' '}
                            {PLANT_LOCATION_METADATA[plant.location][metaLang]}
                          </Text>
                        )}
                      </View>
                      {plant.notes && (
                        <Text style={[styles.plantNotes, { color: theme.textSecondary }]}>
                          {getPlantDisplayNotes(plant.name, plant.notes, language)}
                        </Text>
                      )}
                      {hasCompanions && (
                        <TouchableOpacity
                          testID={`companions-toggle-${plant.id}`}
                          onPress={() => toggleCompanions(plant.id)}
                          accessibilityRole="button"
                          accessibilityState={{ expanded: companionsOpen }}
                          style={styles.companionToggle}
                        >
                          <Text style={[styles.companionToggleText, { color: theme.primary }]}>
                            {t('plants.companions') as string} {companionsOpen ? '▴' : '▾'}
                          </Text>
                        </TouchableOpacity>
                      )}
                      {hasCompanions && companionsOpen && (
                        <View testID={`companions-${plant.id}`} style={styles.companionBox}>
                          {companions.good.length > 0 && (
                            <Text style={[styles.companionText, { color: theme.text }]}>
                              🤝 {t('plants.companionGood') as string}:{' '}
                              {formatNames(companions.good)}
                            </Text>
                          )}
                          {companions.bad.length > 0 && (
                            <Text style={[styles.companionText, { color: theme.text }]}>
                              ⚠️ {t('plants.companionBad') as string}: {formatNames(companions.bad)}
                            </Text>
                          )}
                          {rotation && (
                            <View testID={`rotation-${plant.id}`}>
                              <Text style={[styles.companionText, { color: theme.text }]}>
                                🔄 {t('plants.rotation') as string}:{' '}
                                {t(`plants.family.${rotation.family}`) as string}
                                {rotation.feeder
                                  ? ` · ${t(`plants.feeder.${rotation.feeder}`) as string}`
                                  : ''}
                              </Text>
                              <Text style={[styles.companionText, { color: theme.text }]}>
                                {t('plants.rotationRule') as string}
                                {rotation.sameFamily.length > 0
                                  ? ` ${(t('plants.rotationSameFamily') as string).replace('{names}', formatNames(rotation.sameFamily))}`
                                  : ''}
                              </Text>
                            </View>
                          )}
                          <Text style={[styles.companionHint, { color: theme.textSecondary }]}>
                            {t('plants.companionHint') as string}
                          </Text>
                        </View>
                      )}
                      <Text style={[styles.activityCount, { color: theme.textSecondary }]}>
                        {plant.activities.length} {t('plants.activities') as string}
                      </Text>
                    </View>
                    <View style={styles.plantActions}>
                      <TouchableOpacity
                        style={[
                          styles.actionButton,
                          { backgroundColor: theme.surface, borderColor: theme.border },
                        ]}
                        onPress={() => setEditingPlant(plant)}
                        accessibilityLabel={`${t('plants.editTitle') as string}: ${getPlantDisplayName(plant.name, language)}`}
                        accessibilityRole="button"
                      >
                        <Icon name="edit" size={18} color={theme.primary} />
                      </TouchableOpacity>
                    </View>
                  </Card>
                );
              })
            )}
          </View>
        </View>
      </ScrollView>

      {showAddPlant && (
        <AddPlantModal
          visible={showAddPlant}
          onClose={() => setShowAddPlant(false)}
          onAdd={handleAddPlant}
        />
      )}
      {editingPlant && (
        <EditPlantModal
          visible={true}
          plant={editingPlant}
          onClose={() => setEditingPlant(null)}
          onDelete={deletePlant}
          onSave={handleEditPlant}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: spacing.md,
  },
  searchInput: {
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    fontSize: 15,
    marginBottom: spacing.sm,
  },
  categoryBarWrap: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  addButton: {
    alignSelf: 'flex-start',
    marginBottom: spacing.md,
  },
  plantList: {
    gap: spacing.sm,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 40,
  },
  plantItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  plantInfo: {
    flex: 1,
  },
  plantNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  plantName: {
    fontSize: 18,
    fontWeight: '600',
    flexShrink: 1,
  },
  plantEmoji: {
    fontSize: 18,
    marginRight: 6,
  },
  plantMeta: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 4,
  },
  plantMetaText: {
    fontSize: 13,
  },
  plantNotes: {
    fontSize: 14,
    marginBottom: 8,
    lineHeight: 20,
  },
  companionToggle: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
    marginBottom: 4,
  },
  companionToggleText: {
    fontSize: 13,
    fontWeight: '600',
  },
  companionBox: {
    marginBottom: 8,
    gap: 4,
  },
  companionText: {
    fontSize: 13,
    lineHeight: 18,
  },
  companionHint: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  activityCount: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  plantActions: {
    flexDirection: 'column',
    gap: 8,
    marginLeft: 12,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
