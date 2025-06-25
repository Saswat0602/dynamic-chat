export const formatLastSeen = (lastSeen: string) => {
    if (!lastSeen) return 'last seen recently';

    const date = new Date(lastSeen);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) return 'last seen recently';
    if (diffInHours < 24) return `last seen ${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;

    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `last seen ${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;

    return `last seen ${date.toLocaleDateString()}`;
};

export const getUserInitials = (name: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};
