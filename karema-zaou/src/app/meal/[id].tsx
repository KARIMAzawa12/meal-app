import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type MealDetails = {
  idMeal: string;
  strMeal: string;
  strMealThumb: string;
  strCategory: string;
  strArea: string;
  strInstructions: string;
  strYoutube: string;
  [key: string]: string | null;
};

type Ingredient = {
  name: string;
  measure: string;
};

const API_BASE = 'https://www.themealdb.com/api/json/v1/1';

function collectIngredients(meal: MealDetails): Ingredient[] {
  return Array.from({ length: 20 }, (_, index) => index + 1)
    .map((index) => {
      const name = meal[`strIngredient${index}`]?.trim() ?? '';
      const measure = meal[`strMeasure${index}`]?.trim() ?? '';
      return { name, measure };
    })
    .filter((ingredient) => ingredient.name.length > 0);
}

function cleanInstructionStep(step: string): string {
  return step
    .replace(/^\s*(?:step\s*)?\d+[\).:\-]?\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitInstructions(text: string): string[] {
  const normalized = text
    .replace(/\r/g, '\n')
    .replace(/\bstep\s*\d+[\).:\-]?\s*/gi, '\n')
    .replace(/(^|\s)\d+[\).]\s+/g, '\n')
    .trim();

  const lineSteps = normalized
    .split('\n')
    .map(cleanInstructionStep)
    .filter(Boolean);

  if (lineSteps.length > 1) {
    return lineSteps;
  }

  return normalized
    .split(/(?:[.!?])\s+/)
    .map(cleanInstructionStep)
    .filter(Boolean);
}

export default function MealDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [meal, setMeal] = useState<MealDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadMeal() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`${API_BASE}/lookup.php?i=${id}`);
        if (!response.ok) {
          throw new Error('Impossible de charger la recette.');
        }
        const data = (await response.json()) as { meals: MealDetails[] | null };
        if (mounted) {
          setMeal(data.meals?.[0] ?? null);
        }
      } catch (detailsError) {
        if (mounted) {
          setError(detailsError instanceof Error ? detailsError.message : 'Une erreur est survenue.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadMeal();
    return () => {
      mounted = false;
    };
  }, [id]);

  const ingredients = useMemo(() => (meal ? collectIngredients(meal) : []), [meal]);
  const instructions = useMemo(
    () => (meal ? splitInstructions(meal.strInstructions ?? '') : []),
    [meal],
  );

  if (loading) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.centered}>
        <ActivityIndicator color="#e92028" size="large" />
      </SafeAreaView>
    );
  }

  if (error || !meal) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.centered}>
        <Text style={styles.errorText}>{error || 'Recette introuvable.'}</Text>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backButtonText}>{'<'} Go back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#fffaf4" />
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backButtonText}>{'<'} Go back</Text>
        </Pressable>

        <View style={styles.hero}>
          <Image source={{ uri: meal.strMealThumb }} style={styles.heroImage} />
          {meal.strYoutube ? (
            <Pressable
              onPress={() => Linking.openURL(meal.strYoutube)}
              style={({ pressed }) => [styles.youtubeBadge, pressed && styles.pressed]}>
              <Text style={styles.youtubeText}>Watch on YouTube</Text>
            </Pressable>
          ) : null}
        </View>

        <Text style={styles.title}>{meal.strMeal}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.metaPill}>{meal.strCategory}</Text>
          <Text style={styles.metaPill}>{meal.strArea}</Text>
        </View>

        <Text style={styles.sectionTitle}>Ingredients</Text>
        <View style={styles.ingredientsCard}>
          {ingredients.map((ingredient) => (
            <View key={ingredient.name} style={styles.ingredientRow}>
              <Text style={styles.ingredientName}>- {ingredient.name}</Text>
              <Text style={styles.ingredientMeasure}>{ingredient.measure}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Instructions</Text>
        <View style={styles.steps}>
          {instructions.map((step, index) => (
            <View key={`${index}-${step}`} style={styles.stepCard}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{index + 1}</Text>
              </View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fffaf4',
  },
  centered: {
    alignItems: 'center',
    backgroundColor: '#fffaf4',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  content: {
    padding: 14,
    paddingBottom: 36,
    paddingTop: 10,
  },
  backButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#f3eee9',
    borderRadius: 8,
    flexDirection: 'row',
    minHeight: 40,
    paddingHorizontal: 14,
  },
  backButtonText: {
    color: '#181514',
    fontSize: 16,
    fontWeight: '800',
  },
  hero: {
    borderRadius: 8,
    marginTop: 24,
    overflow: 'hidden',
  },
  heroImage: {
    aspectRatio: 1.9,
    width: '100%',
  },
  youtubeBadge: {
    backgroundColor: 'rgba(20, 18, 18, 0.72)',
    borderRadius: 8,
    bottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    position: 'absolute',
    right: 12,
  },
  youtubeText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.75,
  },
  title: {
    color: '#151211',
    fontSize: 21,
    fontWeight: '900',
    lineHeight: 27,
    marginTop: 18,
    textAlign: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    marginTop: 12,
  },
  metaPill: {
    backgroundColor: '#f1e8df',
    borderRadius: 8,
    color: '#5c4f46',
    fontSize: 13,
    fontWeight: '700',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  sectionTitle: {
    color: '#151211',
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 10,
    marginTop: 26,
  },
  ingredientsCard: {
    backgroundColor: '#fffdfb',
    borderRadius: 8,
    overflow: 'hidden',
  },
  ingredientRow: {
    borderBottomColor: '#eee5dd',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    minHeight: 42,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  ingredientName: {
    color: '#24201d',
    flex: 1,
    fontSize: 15,
  },
  ingredientMeasure: {
    color: '#8a7f78',
    flex: 1,
    fontSize: 14,
    textAlign: 'right',
  },
  steps: {
    gap: 10,
  },
  stepCard: {
    alignItems: 'flex-start',
    backgroundColor: '#fffdfb',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 12,
    padding: 12,
  },
  stepNumber: {
    alignItems: 'center',
    backgroundColor: '#302d2b',
    borderRadius: 14,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  stepNumberText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
  },
  stepText: {
    color: '#2a2522',
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
  },
  errorText: {
    color: '#aa1f1f',
    fontSize: 16,
    marginBottom: 18,
    textAlign: 'center',
  },
});
