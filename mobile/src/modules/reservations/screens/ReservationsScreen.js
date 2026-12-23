import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { reservationsApi } from '../services/reservationsApi';
export function ReservationsScreen({ onSelect }) {
  const [items, setItems] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const load = useCallback(async () => { setLoading(true); setError(''); try { setItems(await reservationsApi.mine()); } catch (e) { setError(e.message); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  if (loading) return <ActivityIndicator color="#2d438d" size="large" />;
  if (error) return <View><Text style={{ color: '#a43d48' }}>{error}</Text><TouchableOpacity onPress={load}><Text style={{ color: '#2d438d', marginTop: 12 }}>Réessayer</Text></TouchableOpacity></View>;
  if (!items.length) return <Text style={{ color: '#68728a' }}>Vous n’avez pas encore de réservation.</Text>;
  return <View>{items.map((item) => <TouchableOpacity key={item.id} onPress={() => onSelect(item)} style={{ backgroundColor: '#fff', padding: 17, borderRadius: 14, marginBottom: 12 }}><Text style={{ color: '#18234a', fontSize: 17, fontWeight: '800' }}>{item.event?.title || `Événement ${item.eventId}`}</Text><Text style={{ color: '#68728a', marginTop: 6 }}>{item.quantity} place(s) · {item.totalAmount} MAD</Text><Text style={{ color: '#5367b1', fontWeight: '700', marginTop: 8 }}>{item.status}</Text></TouchableOpacity>)}</View>;
}
