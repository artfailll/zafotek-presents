// Yönetim paneli, kaydedilen değişikliğin yayına çıktığını buradan anlar.
export const GET = () => new Response(JSON.stringify({ commit: process.env.GITHUB_SHA ?? 'yerel' }), { headers: { 'content-type': 'application/json' } });
