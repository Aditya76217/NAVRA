import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { fetchTrains, fetchTrainDetails, fetchTrainETA } from './src/services/api';

export default function App() {
  const [trains, setTrains] = useState<any[]>([]);
  const [selectedTrain, setSelectedTrain] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTrains = async () => {
    try {
      setError(null);
      const data = await fetchTrains(searchQuery || undefined);
      setTrains(data.trains || []);
    } catch (e: any) {
      setError('Unable to connect to NAVRA Backend (http://localhost:8000)');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadTrains();
    const interval = setInterval(loadTrains, 15000);
    return () => clearInterval(interval);
  }, [searchQuery]);

  const selectTrain = async (trainId: string) => {
    setLoading(true);
    try {
      const details = await fetchTrainDetails(trainId);
      setSelectedTrain(details);
    } catch (e: any) {
      setError('Failed to fetch train details');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    if (selectedTrain) {
      selectTrain(selectedTrain.info.train_id);
    } else {
      loadTrains();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>NAVRA</Text>
        <Text style={styles.headerSubtitle}>Intelligent Navigation & Control System</Text>
        <View style={styles.badgeContainer}>
          <Text style={styles.badgeText}>⚡ SIMULATED LIVE FEED</Text>
        </View>
      </View>

      {error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadTrains}>
            <Text style={styles.retryButtonText}>Retry Connection</Text>
          </TouchableOpacity>
        </View>
      ) : selectedTrain ? (
        /* Train Detail View */
        <ScrollView
          style={styles.detailContainer}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <TouchableOpacity style={styles.backButton} onPress={() => setSelectedTrain(null)}>
            <Text style={styles.backButtonText}>← Back to Train List</Text>
          </TouchableOpacity>

          <View style={styles.card}>
            <Text style={styles.trainNumber}>{selectedTrain.info?.train_id}</Text>
            <Text style={styles.trainName}>{selectedTrain.info?.train_name}</Text>
            <Text style={styles.routeText}>
              {selectedTrain.info?.source_station} → {selectedTrain.info?.destination_station}
            </Text>
          </View>

          {/* Key Metrics */}
          <View style={styles.metricsRow}>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Speed</Text>
              <Text style={styles.metricValue}>
                {Math.round(selectedTrain.state?.current_speed || 0)} km/h
              </Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Delay</Text>
              <Text
                style={[
                  styles.metricValue,
                  (selectedTrain.state?.current_delay_minutes || 0) > 30
                    ? styles.delayHigh
                    : (selectedTrain.state?.current_delay_minutes || 0) > 5
                    ? styles.delayMed
                    : styles.delayLow,
                ]}
              >
                {(selectedTrain.state?.current_delay_minutes || 0) > 0 ? '+' : ''}
                {Math.round(selectedTrain.state?.current_delay_minutes || 0)} min
              </Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Confidence</Text>
              <Text style={styles.metricValue}>
                {Math.round((selectedTrain.eta?.confidence || 0) * 100)}%
              </Text>
            </View>
          </View>

          {/* Dynamic ETA Prediction */}
          <View style={styles.etaCard}>
            <Text style={styles.etaHeader}>Destination ETA (ML Predicted)</Text>
            <Text style={styles.etaBig}>{selectedTrain.eta?.destination_eta || '—'}</Text>
            {selectedTrain.eta?.eta_range && (
              <Text style={styles.etaRange}>
                Range: {selectedTrain.eta.eta_range.early} – {selectedTrain.eta.eta_range.late}
              </Text>
            )}
            <Text style={styles.etaSub}>
              Next: {selectedTrain.eta?.next_station} ({selectedTrain.eta?.next_station_eta || '—'})
            </Text>
          </View>

          {/* Upcoming Station Stops */}
          <View style={styles.stopsContainer}>
            <Text style={styles.sectionTitle}>Station Schedule & Predicted ETAs</Text>
            {selectedTrain.eta?.station_etas?.map((s: any, idx: number) => (
              <View key={idx} style={[styles.stopRow, s.is_current && styles.currentStopRow]}>
                <View>
                  <Text style={styles.stopName}>{s.station_name}</Text>
                  <Text style={styles.stopCode}>{s.station_code}</Text>
                </View>
                <View style={styles.stopTimeCol}>
                  <Text style={styles.predictedTime}>{s.predicted_arrival || '—'}</Text>
                  <Text style={styles.schedTime}>Sched: {s.scheduled_arrival || '—'}</Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      ) : (
        /* Train Search / List View */
        <View style={styles.listWrapper}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search train by name or number..."
            placeholderTextColor="#64748b"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          {loading && !refreshing ? (
            <ActivityIndicator size="large" color="#3b82f6" style={{ marginTop: 40 }} />
          ) : (
            <FlatList
              data={trains}
              keyExtractor={(item) => item.train_id}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.trainCard} onPress={() => selectTrain(item.train_id)}>
                  <View style={styles.trainRow}>
                    <Text style={styles.cardTrainNo}>{item.train_id}</Text>
                    <Text
                      style={[
                        styles.statusBadge,
                        item.status === 'ON_TIME'
                          ? styles.statusOnTime
                          : item.status === 'DELAYED'
                          ? styles.statusDelayed
                          : styles.statusSevere,
                      ]}
                    >
                      {item.status.replace(/_/g, ' ')}
                    </Text>
                  </View>
                  <Text style={styles.cardTrainName}>{item.train_name}</Text>
                  <Text style={styles.cardRoute}>
                    {item.source_station} → {item.destination_station}
                  </Text>
                  <View style={styles.cardFooter}>
                    <Text style={styles.cardDelay}>
                      Delay: {item.current_delay_minutes > 0 ? `+${Math.round(item.current_delay_minutes)}m` : '0m'}
                    </Text>
                    <Text style={styles.cardETA}>ETA: {item.destination_eta || '—'}</Text>
                  </View>
                </TouchableOpacity>
              )}
            />
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  header: {
    padding: 16,
    backgroundColor: '#1e293b',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  badgeContainer: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: 'rgba(245, 158, 11, 0.3)',
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 8,
  },
  badgeText: {
    color: '#f59e0b',
    fontSize: 10,
    fontWeight: 'bold',
  },
  listWrapper: {
    flex: 1,
    padding: 16,
  },
  searchInput: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#ffffff',
    marginBottom: 12,
  },
  trainCard: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  trainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTrainNo: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#60a5fa',
    fontFamily: 'monospace',
  },
  cardTrainName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#f8fafc',
    marginTop: 4,
  },
  cardRoute: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  cardDelay: {
    fontSize: 12,
    color: '#cbd5e1',
  },
  cardETA: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#38bdf8',
    fontFamily: 'monospace',
  },
  statusBadge: {
    fontSize: 10,
    fontWeight: 'bold',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusOnTime: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    color: '#34d399',
  },
  statusDelayed: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    color: '#fbbf24',
  },
  statusSevere: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    color: '#f87171',
  },
  detailContainer: {
    flex: 1,
    padding: 16,
  },
  backButton: {
    marginBottom: 12,
  },
  backButtonText: {
    color: '#60a5fa',
    fontSize: 14,
    fontWeight: '500',
  },
  card: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    padding: 16,
  },
  trainNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#60a5fa',
    fontFamily: 'monospace',
  },
  trainName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginTop: 4,
  },
  routeText: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 4,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 12,
  },
  metricBox: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 10,
    padding: 12,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 11,
    color: '#94a3b8',
  },
  metricValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
    marginTop: 4,
  },
  delayLow: { color: '#34d399' },
  delayMed: { color: '#fbbf24' },
  delayHigh: { color: '#f87171' },
  etaCard: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    marginBottom: 16,
  },
  etaHeader: {
    fontSize: 13,
    color: '#93c5fd',
    fontWeight: '600',
  },
  etaBig: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#60a5fa',
    fontFamily: 'monospace',
    marginVertical: 4,
  },
  etaRange: {
    fontSize: 13,
    color: '#cbd5e1',
  },
  etaSub: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 8,
  },
  stopsContainer: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    padding: 16,
    marginBottom: 40,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 12,
  },
  stopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  currentStopRow: {
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    borderRadius: 6,
    paddingHorizontal: 8,
  },
  stopName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f8fafc',
  },
  stopCode: {
    fontSize: 11,
    color: '#64748b',
    fontFamily: 'monospace',
  },
  stopTimeCol: {
    alignItems: 'flex-end',
  },
  predictedTime: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#38bdf8',
    fontFamily: 'monospace',
  },
  schedTime: {
    fontSize: 11,
    color: '#94a3b8',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    color: '#f87171',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
});
