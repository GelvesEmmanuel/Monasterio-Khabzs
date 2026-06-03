type ResultPageProps = {
  params: Promise<{ sessionId: string }>;
};

export default async function ResultPage({ params }: ResultPageProps) {
  const { sessionId } = await params;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-4 px-6 py-12">
      <h1 className="text-2xl font-semibold">Resultado del cuestionario</h1>
      <p className="text-neutral-600">Sesion: {sessionId}</p>
    </main>
  );
}
