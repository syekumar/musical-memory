export default function LoadingSpinner({ size = 'md', text = '' }) {
  const sizes = { sm: 'w-5 h-5', md: 'w-8 h-8', lg: 'w-12 h-12' }
  return (
    <div className="flex flex-col items-center justify-center gap-2">
      <div className={`${sizes[size]} border-2 border-pink-500/25 border-t-pink-500 rounded-full animate-spin`} />
      {text && <p className="text-slate-400 text-xs tracking-wider animate-pulse">{text}</p>}
    </div>
  )
}
