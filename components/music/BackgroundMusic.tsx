'use client'; // Requerido en Next.js App Router para usar Hooks y Web APIs

import { useEffect, useRef, useState } from 'react';

export default function BackgroundMusic() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    // Inicializamos el objeto de Audio en el cliente
    audioRef.current = new Audio('/echoes_of_lumen-zen-music-595725.mp3');
    audioRef.current.loop = true; // Hace que la música se repita indefinidamente
    audioRef.current.volume = 0.15; // Volumen bajo (15%) ideal para ambiente

    // Intento de Autoplay: Intentar reproducir si el usuario ya hizo clic antes en el sitio
    const handleAutoplay = () => {
      audioRef.current?.play()
        .then(() => setIsPlaying(true))
        .catch(() => console.log("Autoplay bloqueado. Esperando interacción del usuario."));
      
      // Removemos los listeners una vez se ejecute el intento
      window.removeEventListener('click', handleAutoplay);
    };

    window.addEventListener('click', handleAutoplay);

    // Limpieza al desmontar el componente (por ejemplo, si el usuario sale del chat)
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      window.removeEventListener('click', handleAutoplay);
    };
  }, []);

  const togglePlay = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch((err) => console.error("Error al reproducir:", err));
    }
    setIsPlaying(!isPlaying);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <button
        onClick={togglePlay}
        className="p-3 bg-gray-800 text-white rounded-full shadow-lg hover:bg-gray-700 transition"
        title={isPlaying ? "Silenciar música" : "Escuchar música de fondo"}
      >
        {isPlaying ? '🎵 Música: ON' : '🔇 Música: OFF'}
      </button>
    </div>
  );
}