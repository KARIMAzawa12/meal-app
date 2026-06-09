import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Category = {
  idCategory: string;
  strCategory: string;
  strCategoryThumb: string;
};

type MealSummary = {
  idMeal: string;
  strMeal: string;
  strMealThumb: string;
};

const API_BASE = 'https://www.themealdb.com/api/json/v1/1';

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE}/${path}`);
  if (!response.ok) {
    throw new Error('Impossible de charger les donnees.');
  }
  return response.json() as Promise<T>;
}

export default function HomeScreen() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('Beef');
  const [meals, setMeals] = useState<MealSummary[]>([]);
  const [query, setQuery] = useState('');
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingMeals, setLoadingMeals] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const title = useMemo(() => {
    const trimmedQuery = query.trim();
    if (trimmedQuery) {
      return `Recherche : ${trimmedQuery}`;
    }
    return `Plats de la categorie: ${selectedCategory}`;
  }, [query, selectedCategory]);

  const loadCategories = useCallback(async () => {
    setLoadingCategories(true);
    const data = await fetchJson<{ categories: Category[] }>('categories.php');
    setCategories(data.categories ?? []);
    setLoadingCategories(false);
  }, []);

  const loadMeals = useCallback(async () => {
    setLoadingMeals(true);
    setError('');

    try {
      const trimmedQuery = query.trim();
      const path = trimmedQuery
        ? `search.php?s=${encodeURIComponent(trimmedQuery)}`
        : `filter.php?c=${encodeURIComponent(selectedCategory)}`;
      const data = await fetchJson<{ meals: MealSummary[] | null }>(path);
      setMeals(data.meals ?? []);
    } catch (mealError) {
      setError(mealError instanceof Error ? mealError.message : 'Une erreur est survenue.');
      setMeals([]);
    } finally {
      setLoadingMeals(false);
    }
  }, [query, selectedCategory]);

  useEffect(() => {
    loadCategories().catch(() => {
      setError('Impossible de charger les categories.');
      setLoadingCategories(false);
    });
  }, [loadCategories]);

  useEffect(() => {
    loadMeals();
  }, [loadMeals]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([loadCategories(), loadMeals()]);
    } finally {
      setRefreshing(false);
    }
  }, [loadCategories, loadMeals]);

  const chooseCategory = (category: string) => {
    setQuery('');
    setSelectedCategory(category);
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#fffaf4" />
      <FlatList
        data={meals}
        keyExtractor={(item) => item.idMeal}
        numColumns={2}
        columnWrapperStyle={styles.mealRow}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        ListHeaderComponent={
          <View>
            <Text style={styles.appTitle}>karema zaou</Text>
            <Text style={styles.screenTitle}>Categories</Text>

            <View style={styles.searchBox}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Rechercher un plat..."
                placeholderTextColor="#9b8f86"
                returnKeyType="search"
                style={styles.searchInput}
              />
              {query.length > 0 ? (
                <Pressable onPress={() => setQuery('')} style={styles.clearButton}>
                  <Text style={styles.clearText}>x</Text>
                </Pressable>
              ) : null}
            </View>

            {loadingCategories ? (
              <ActivityIndicator color="#e92028" style={styles.categoryLoader} />
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryList}>
                {categories.map((category) => {
                  const isSelected = category.strCategory === selectedCategory && !query.trim();
                  return (
                    <Pressable
                      key={category.idCategory}
                      onPress={() => chooseCategory(category.strCategory)}
                      style={[styles.categoryCard, isSelected && styles.categoryCardSelected]}>
                      <Image source={{ uri: category.strCategoryThumb }} style={styles.categoryImage} />
                      <Text
                        numberOfLines={1}
                        style={[styles.categoryText, isSelected && styles.categoryTextSelected]}>
                        {category.strCategory}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            <Text style={styles.sectionTitle}>{title}</Text>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {loadingMeals ? <ActivityIndicator color="#e92028" style={styles.mealLoader} /> : null}
            {!loadingMeals && meals.length === 0 ? (
              <Text style={styles.emptyText}>Aucun plat trouve.</Text>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/meal/${item.idMeal}` as never)}
            style={({ pressed }) => [styles.mealCard, pressed && styles.pressed]}>
            <Image source={{ uri: item.strMealThumb }} style={styles.mealImage} />
            <Text numberOfLines={2} style={styles.mealName}>
              {item.strMeal}
            </Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fffaf4',
  },
  content: {
    paddingHorizontal: 14,
    paddingBottom: 28,
    paddingTop: 10,
  },
  appTitle: {
    color: '#e92028',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0,
    marginTop: 8,
    textTransform: 'uppercase',
  },
  screenTitle: {
    color: '#171313',
    fontSize: 24,
    fontWeight: '800',
    marginTop: 8,
  },
  searchBox: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#f0dfd1',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    marginTop: 14,
    paddingHorizontal: 12,
  },
  searchInput: {
    color: '#171313',
    flex: 1,
    fontSize: 15,
    height: 46,
  },
  clearButton: {
    alignItems: 'center',
    backgroundColor: '#f3ebe5',
    borderRadius: 14,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  clearText: {
    color: '#5d5148',
    fontSize: 16,
    fontWeight: '800',
  },
  categoryLoader: {
    height: 118,
  },
  categoryList: {
    gap: 10,
    paddingTop: 14,
    paddingBottom: 4,
  },
  categoryCard: {
    alignItems: 'center',
    backgroundColor: '#f3f0ee',
    borderRadius: 8,
    height: 112,
    justifyContent: 'space-between',
    overflow: 'hidden',
    paddingBottom: 8,
    width: 94,
  },
  categoryCardSelected: {
    backgroundColor: '#ef111b',
  },
  categoryImage: {
    height: 78,
    width: 94,
  },
  categoryText: {
    color: '#1d1917',
    fontSize: 13,
    maxWidth: 86,
  },
  categoryTextSelected: {
    color: '#ffffff',
    fontWeight: '800',
  },
  sectionTitle: {
    color: '#141111',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 12,
    marginTop: 14,
  },
  mealLoader: {
    marginVertical: 80,
  },
  mealRow: {
    gap: 16,
  },
  mealCard: {
    backgroundColor: '#f0eeec',
    borderRadius: 8,
    flex: 1,
    marginBottom: 16,
    minHeight: 188,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.75,
  },
  mealImage: {
    aspectRatio: 1.1,
    width: '100%',
  },
  mealName: {
    color: '#22201e',
    fontSize: 14,
    lineHeight: 18,
    paddingHorizontal: 8,
    paddingVertical: 10,
    textAlign: 'center',
  },
  errorText: {
    backgroundColor: '#fff0ed',
    borderRadius: 8,
    color: '#aa1f1f',
    marginBottom: 12,
    padding: 12,
  },
  emptyText: {
    color: '#7b7069',
    fontSize: 15,
    paddingVertical: 60,
    textAlign: 'center',
  },
});
