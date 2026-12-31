const block = "rounded-xl bg-gray-200 dark:bg-zinc-800";

const PageSkeleton = () => (
    <div role="status" aria-label="Loading page" className="w-full max-w-6xl mx-auto space-y-6 animate-pulse">
        <div className={`h-12 w-72 max-w-full ${block}`} />

        <div className="grid grid-cols-1 min-[480px]:grid-cols-2 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
                <div key={i} className={`h-28 ${block}`} />
            ))}
        </div>

        <div className={`h-72 ${block}`} />
    </div>
);

export default PageSkeleton;