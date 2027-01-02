export default function EventLoading() {
  return (
    <div className="min-h-screen public-dark-bg text-[#faf6ee] flex flex-col items-center py-10 px-4 animate-pulse">
      <div className="w-32 h-12 bg-[#faf6ee]/10 rounded-xl mb-4" />
      <div className="w-60 h-8 bg-[#faf6ee]/10 rounded-xl mb-2" />
      <div className="w-36 h-4 bg-[#faf6ee]/5 rounded-md mb-10" />

      <div className="w-full max-w-6xl grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className="aspect-[1/2] sm:aspect-[9/16] bg-[#221915]/80 border border-[#faf6ee]/10 rounded-2xl p-2"
          >
            <div className="w-full h-full bg-[#faf6ee]/5 rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
