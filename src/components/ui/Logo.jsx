export default function Logo({ className = '' }) {
    return (
        <span className={`inline-flex items-center gap-2.5 text-lg font-bold tracking-tight ${className}`}>
            <svg viewBox="6 6 20 20" className="size-7" aria-hidden="true">
                <path d="M7 11.5 16 7l9 4.5v9L16 25l-9-4.5z" fill="#f2a541" />
                <path d="m7 11.5 9 4.5v9l-9-4.5z" fill="#d9822b" />
                <path d="m16 16 9-4.5L16 7l-9 4.5z" fill="#ffd08a" />
            </svg>
            InventarioApp
        </span>
    );
}
