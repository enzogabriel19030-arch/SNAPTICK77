
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, Linking, StatusBar, ActivityIndicator
} from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { VideoView, useVideoPlayer } from 'expo-video';

// PLAYER SEPARADO
function PlayerScreen({ item }) {
  const player = useVideoPlayer(item.uri, player => {
    player.play();
  });

  return (
    <View>
      <Text style={styles.sectionTitle}>PLAYER DE VÍDEO</Text>
      <VideoView
        player={player}
        style={styles.player}
        nativeControls
        contentFit="contain"
        fullscreenOptions={{ enable: true }}
      />
      <Text style={styles.videoName}>{item.name}</Text>
    </View>
  );
}

export default function App() {
  const [tab, setTab] = useState('Início');
  const [url, setUrl] = useState('');
  const [downloads, setDownloads] = useState([]);
  const [history, setHistory] = useState([]);
  const [library, setLibrary] = useState([]);
  const [playing, setPlaying] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  const isSocialLink = value =>
    /youtube\.com|youtu\.be|tiktok\.com/i.test(value);

  const isDirectVideo = value =>
    /\.(mp4|mov|webm|m4v)(\?.*)?$/i.test(value);

  async function downloadVideo() {
    const link = url.trim();

    if (!link || !/^https?:\/\//i.test(link)) {
      Alert.alert('Link inválido', 'Cole um link válido começando com https://');
      return;
    }

    setHistory(old => [link, ...old]);

    if (isSocialLink(link)) {
      Alert.alert(
        'Plataforma identificada',
        'Use as opções oficiais de download ou exportação da plataforma. O SnapTik não consegue baixar diretamente qualquer vídeo dessas redes.',
        [
          { text: 'Fechar', style: 'cancel' },
          {
            text: 'Abrir link',
            onPress: () => Linking.openURL(link)
          }
        ]
      );
      return;
    }

    if (!isDirectVideo(link)) {
      Alert.alert(
        'Link não reconhecido',
        'Por enquanto, use um link direto para um vídeo MP4, MOV ou WEBM autorizado.'
      );
      return;
    }

    if (!FileSystem.documentDirectory) {
      Alert.alert('Erro', 'A pasta de armazenamento não está disponível.');
      return;
    }

    try {
      setLoading(true);
      setProgress(0);

      const name = `SnapTik_${Date.now()}.mp4`;
      const destination = FileSystem.documentDirectory + name;

      const task = FileSystem.createDownloadResumable(
        link,
        destination,
        {},
        downloadProgress => {
          const total = downloadProgress.totalBytesExpectedToWrite;
          const written = downloadProgress.totalBytesWritten;

          if (total > 0) {
            setProgress(Math.floor((written / total) * 100));
          }
        }
      );

      const result = await task.downloadAsync();

      if (!result || !result.uri) {
        throw new Error('Download não concluído');
      }

      const item = {
        id: Date.now().toString(),
        name,
        uri: result.uri
      };

      setDownloads(old => [item, ...old]);
      setLibrary(old => [item, ...old]);
      setUrl('');
      setProgress(100);

      Alert.alert('Concluído!', 'O vídeo foi salvo na biblioteca do SnapTik.');
    } catch (error) {
      Alert.alert(
        'Falha no download',
        'Não foi possível baixar esse arquivo. Confira o link e tente novamente.'
      );
    } finally {
      setLoading(false);
    }
  }

  function playVideo(item) {
    setPlaying(item);
    setTab('Player');
  }

  function deleteVideo(item) {
    Alert.alert('Excluir vídeo?', item.name, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            await FileSystem.deleteAsync(item.uri, {
              idempotent: true
            });
          } catch (error) {}

          setLibrary(old => old.filter(v => v.id !== item.id));
          setDownloads(old => old.filter(v => v.id !== item.id));

          if (playing?.id === item.id) {
            setPlaying(null);
            setTab('Biblioteca');
          }
        }
      }
    ]);
  }

  function Header() {
    return (
      <View style={styles.header}>
        <Text style={styles.logo}>
          SNAP<Text style={{ color: '#999' }}>TIK</Text>
        </Text>
        <Text style={styles.subtitle}>SEUS VÍDEOS. SEU ESPAÇO.</Text>
      </View>
    );
  }

  function Button({ title, onPress, secondary }) {
    return (
      <TouchableOpacity
        style={[styles.button, secondary && styles.secondary]}
        onPress={onPress}
        activeOpacity={0.75}
      >
        <Text style={[styles.buttonText, secondary && { color: '#fff' }]}>
          {title}
        </Text>
      </TouchableOpacity>
    );
  }

  function VideoList({ items }) {
    if (items.length === 0) {
      return <Text style={styles.empty}>Nenhum vídeo por aqui ainda.</Text>;
    }

    return (
      <View>
        {items.map(item => (
          <View style={styles.videoRow} key={item.id}>
            <TouchableOpacity
              style={{ flex: 1 }}
              onPress={() => playVideo(item)}
            >
              <Text style={styles.videoName}>▶  {item.name}</Text>
              <Text style={styles.small}>Toque para reproduzir</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => deleteVideo(item)}>
              <Text style={styles.delete}>EXCLUIR</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    );
  }

  function renderContent() {
    if (tab === 'Início') {
      return (
        <>
          <View style={styles.hero}>
            <Text style={styles.heroTitle}>SEU VÍDEO COMEÇA AQUI.</Text>

            <Text style={styles.description}>
              Cole um link direto de vídeo autorizado para salvar no aplicativo.
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Cole seu link aqui..."
              placeholderTextColor="#777"
              value={url}
              onChangeText={setUrl}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Button
              title={loading ? 'BAIXANDO...' : 'BAIXAR AGORA'}
              onPress={downloadVideo}
            />

            {loading && (
              <View style={styles.progressBox}>
                <ActivityIndicator color="#fff" />
                <Text style={styles.progressText}>
                  Baixando: {progress}%
                </Text>
                <View style={styles.progressTrack}>
                  <View
                    style={[styles.progressFill, { width: `${progress}%` }]}
                  />
                </View>
              </View>
            )}
          </View>

          <Text style={styles.sectionTitle}>ACESSO RÁPIDO</Text>

          <View style={styles.quick}>
            {['Biblioteca', 'Downloads', 'Histórico'].map(name => (
              <TouchableOpacity
                key={name}
                style={styles.quickCard}
                onPress={() => setTab(name)}
              >
                <Text style={styles.quickText}>{name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      );
    }

    if (tab === 'Player') {
      return playing ? (
        <PlayerScreen item={playing} />
      ) : (
        <Text style={styles.empty}>Escolha um vídeo na biblioteca.</Text>
      );
    }

    if (tab === 'Biblioteca') {
      return (
        <>
          <Text style={styles.sectionTitle}>MINHA BIBLIOTECA</Text>
          <VideoList items={library} />
        </>
      );
    }

    if (tab === 'Downloads') {
      return (
        <>
          <Text style={styles.sectionTitle}>DOWNLOADS CONCLUÍDOS</Text>
          <VideoList items={downloads} />
        </>
      );
    }

    if (tab === 'Histórico') {
      return (
        <>
          <Text style={styles.sectionTitle}>HISTÓRICO DE LINKS</Text>

          {history.length === 0 ? (
            <Text style={styles.empty}>Seu histórico está vazio.</Text>
          ) : (
            history.map((item, index) => (
              <View style={styles.videoRow} key={index}>
                <Text style={styles.historyText} numberOfLines={2}>
                  {item}
                </Text>
              </View>
            ))
          )}

          <Button
            title="LIMPAR HISTÓRICO"
            secondary
            onPress={() => setHistory([])}
          />
        </>
      );
    }

    return (
      <>
        <Text style={styles.sectionTitle}>CONFIGURAÇÕES</Text>
        <Text style={styles.description}>SnapTik • Versão 1.1</Text>
        <Text style={styles.description}>
          Seus arquivos ficam armazenados na pasta privada do aplicativo.
        </Text>
      </>
    );
  }

  const tabs = [
    'Início',
    'Downloads',
    'Biblioteca',
    'Histórico',
    'Ajustes'
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#090909" />

      <Header />

      <ScrollView
        style={styles.content}
        contentContainerStyle={{ paddingBottom: 30 }}
      >
        {renderContent()}
      </ScrollView>

      <View style={styles.nav}>
        {tabs.map(name => (
          <TouchableOpacity
            key={name}
            onPress={() => setTab(name)}
          >
            <Text style={[
              styles.navText,
              (tab === name || (name === 'Ajustes' && tab === 'Ajustes'))
                && styles.active
            ]}>
              {name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090909'
  },
  header: {
    paddingTop: 22,
    paddingBottom: 18,
    paddingHorizontal: 22,
    borderBottomWidth: 1,
    borderColor: '#222'
  },
  logo: {
    fontSize: 29,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 2
  },
  subtitle: {
    fontSize: 9,
    color: '#777',
    letterSpacing: 3,
    marginTop: 3
  },
  content: {
    flex: 1,
    padding: 20
  },
  hero: {
    backgroundColor: '#151515',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#292929',
    marginTop: 10
  },
  heroTitle: {
    fontSize: 23,
    fontWeight: '900',
    color: '#fff'
  },
  description: {
    color: '#999',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 10,
    marginBottom: 12
  },
  input: {
    backgroundColor: '#080808',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    padding: 15,
    color: '#fff',
    marginTop: 10
  },
  button: {
    backgroundColor: '#fff',
    padding: 17,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 15
  },
  secondary: {
    backgroundColor: '#292929'
  },
  buttonText: {
    color: '#080808',
    fontWeight: '900',
    letterSpacing: 1
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#fff',
    marginTop: 25,
    marginBottom: 15
  },
  quick: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9
  },
  quickCard: {
    backgroundColor: '#191919',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#303030'
  },
  quickText: {
    color: '#fff',
    fontWeight: '700'
  },
  nav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 17,
    backgroundColor: '#111',
    borderTopWidth: 1,
    borderColor: '#292929'
  },
  navText: {
    fontSize: 10,
    color: '#777',
    fontWeight: '700'
  },
  active: {
    color: '#fff'
  },
  empty: {
    color: '#777',
    textAlign: 'center',
    padding: 30
  },
  videoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#171717',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10
  },
  videoName: {
    color: '#fff',
    fontWeight: '700'
  },
  small: {
    color: '#777',
    fontSize: 11,
    marginTop: 5
  },
  delete: {
    color: '#aaa',
    fontSize: 10,
    fontWeight: '900',
    padding: 8
  },
  historyText: {
    color: '#ccc',
    fontSize: 12,
    flex: 1
  },
  player: {
    width: '100%',
    height: 240,
    backgroundColor: '#000',
    marginTop: 15
  },
  progressBox: {
    marginTop: 18,
    alignItems: 'center'
  },
  progressText: {
    color: '#fff',
    marginTop: 8
  },
  progressTrack: {
    width: '100%',
    height: 6,
    backgroundColor: '#333',
    borderRadius: 10,
    marginTop: 10,
    overflow: 'hidden'
  },
  progressFill: {
    height: 6,
    backgroundColor: '#fff',
    borderRadius: 10
  }
});
