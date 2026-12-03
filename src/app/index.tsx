
import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  ScrollView
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import {
  addExpense,
  getFilteredExpenses,
  updateExpense,
  deleteExpense,
  getFilteredTotal
} from '../../db/database';

const CATEGORIES = ['Food', 'Transport', 'Bills', 'Other'];
const FILTER_OPTIONS = ['All', ...CATEGORIES];

type Expense = {
  id: number;
  title: string;
  amount: number;
  category: string;
  date: string;
};

export default function ExpenseTrackerScreen() {
  const db = useSQLiteContext();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [total, setTotal] = useState(0);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');

  const [selectedFilter, setSelectedFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = useCallback(async () => {
    const data = await getFilteredExpenses(db, selectedFilter, searchQuery);
    const sum = await getFilteredTotal(db, selectedFilter, searchQuery);

    setExpenses(data as Expense[]);
    setTotal(sum);
  }, [db, selectedFilter, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setAmount('');
    setCategory('Food');
  };

  const handleSave = async () => {
    const parsedAmount = parseFloat(amount);

    if (!title.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Invalid Input', 'Please enter a valid title and amount.');
      return;
    }

    if (editingId !== null) {
      await updateExpense(db, editingId, title.trim(), parsedAmount, category);
    } else {
      await addExpense(db, title.trim(), parsedAmount, category);
    }

    resetForm();
    await loadData();
  };

  const handleStartEdit = (item: Expense) => {
    setEditingId(item.id);
    setTitle(item.title);
    setAmount(item.amount.toString());
    setCategory(item.category);
  };

  const handleDelete = async (id: number) => {
    Alert.alert(
      'Delete Expense',
      'Are you sure you want to delete this expense?',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteExpense(db, id);

            if (editingId === id) {
              resetForm();
            }

            await loadData();
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Expense Tracker</Text>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>
          {selectedFilter === 'All' ? 'Total Spent' : `${selectedFilter} Total`}
        </Text>
        <Text style={styles.summaryAmount}>
          Rs. {total.toFixed(2)}
        </Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.formTitle}>
          {editingId !== null ? 'Edit Expense' : 'New Expense'}
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Expense title (Lunch)"
          value={title}
          onChangeText={setTitle}
        />

        <TextInput
          style={styles.input}
          placeholder="Amount (450)"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />

        <View style={styles.categoryRow}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.chip,
                category === cat && styles.chipActive
              ]}
              onPress={() => setCategory(cat)}
            >
              <Text
                style={[
                  styles.chipText,
                  category === cat && styles.chipTextActive
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.formButtonRow}>
          <TouchableOpacity
            style={[
              styles.addButton,
              editingId !== null && styles.updateButton
            ]}
            onPress={handleSave}
          >
            <Text style={styles.addButtonText}>
              {editingId !== null ? 'Update Expense' : '+ Add Expense'}
            </Text>
          </TouchableOpacity>

          {editingId !== null && (
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={resetForm}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <TextInput
        style={styles.searchInput}
        placeholder="Search expenses by title..."
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {FILTER_OPTIONS.map((filter) => (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterChip,
                selectedFilter === filter && styles.filterChipActive
              ]}
              onPress={() => setSelectedFilter(filter)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedFilter === filter && styles.filterChipTextActive
                ]}
              >
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id.toString()}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            No matching expenses found.
          </Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.card,
              editingId === item.id && styles.cardEditing
            ]}
            onPress={() => handleStartEdit(item)}
            activeOpacity={0.7}
          >
            <View style={styles.cardLeft}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardMeta}>
                {item.category} • {item.date}
              </Text>
            </View>

            <View style={styles.cardRight}>
              <Text style={styles.cardAmount}>
                Rs. {item.amount.toFixed(2)}
              </Text>

              <TouchableOpacity
                onPress={() => handleDelete(item.id)}
              >
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F5FA',
    padding: 16,
    paddingTop: 45
  },
  header: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#202A3C',
    marginBottom: 15
  },
  summaryCard: {
    backgroundColor: '#202B40',
    padding: 16,
    borderRadius: 10,
    marginBottom: 15
  },
  summaryLabel: {
    color: '#AEB8C9',
    fontSize: 12
  },
  summaryAmount: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 3
  },
  form: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 10,
    marginBottom: 12
  },
  formTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#202A3C',
    marginBottom: 10
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E5EA',
    borderRadius: 6,
    padding: 10,
    marginBottom: 8,
    fontSize: 13,
    backgroundColor: '#FFFFFF'
  },
  categoryRow: {
    flexDirection: 'row',
    gap: 6,
    marginVertical: 5
  },
  chip: {
    backgroundColor: '#E9EDF3',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 20
  },
  chipActive: {
    backgroundColor: '#2864E8'
  },
  chipText: {
    fontSize: 11,
    color: '#667085'
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: 'bold'
  },
  formButtonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 7
  },
  addButton: {
    backgroundColor: '#2864E8',
    padding: 11,
    borderRadius: 6,
    flex: 1,
    alignItems: 'center'
  },
  updateButton: {
    backgroundColor: '#07966E'
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 12
  },
  cancelButton: {
    backgroundColor: '#E9EDF3',
    padding: 11,
    borderRadius: 6
  },
  cancelButtonText: {
    color: '#333333',
    fontSize: 12
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E5EA',
    borderRadius: 7,
    padding: 11,
    fontSize: 12,
    marginBottom: 10
  },
  filterContainer: {
    marginBottom: 12
  },
  filterChip: {
    backgroundColor: '#E9EDF3',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 20,
    marginRight: 6
  },
  filterChipActive: {
    backgroundColor: '#202A3C'
  },
  filterChipText: {
    color: '#667085',
    fontSize: 11
  },
  filterChipTextActive: {
    color: '#FFFFFF'
  },
  emptyText: {
    textAlign: 'center',
    color: '#9299A5',
    marginTop: 25,
    fontSize: 12
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  cardEditing: {
    borderWidth: 1,
    borderColor: '#07966E',
    backgroundColor: '#EDFFF8'
  },
  cardLeft: {
    flex: 1
  },
  cardTitle: {
    fontWeight: 'bold',
    fontSize: 13,
    color: '#202A3C'
  },
  cardMeta: {
    fontSize: 10,
    color: '#9299A5',
    marginTop: 5
  },
  cardRight: {
    alignItems: 'flex-end'
  },
  cardAmount: {
    fontWeight: 'bold',
    fontSize: 12,
    color: '#202A3C'
  },
  deleteText: {
    color: '#E05252',
    fontSize: 10,
    marginTop: 6
  }
});