// The one shape of a user everywhere: auth responses and GET /profile.
export function toUserDto(user) {
  return {
    id: user.id,
    name: user.name ?? null,
    email: user.email ?? null,
    phone: user.phone ?? null,
    isGuest: user.isGuest === true,
    avatarUrl: user.avatarUrl ?? null,
    role: user.role,
    governorate: user.governorate ?? null,
    city: user.city ?? null,
    language: user.language ?? null,
    userType: user.userType ?? null,
    lat: user.lat ?? null,
    lng: user.lng ?? null,
    createdAt: user.createdAt,
  };
}
