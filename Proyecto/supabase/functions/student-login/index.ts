

  const publicClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: sessionData, error: sessionError } =
    await publicClient.auth.verifyOtp({
      token_hash: tokenHash,
      type: 'magiclink',
    });
  if (sessionError || !sessionData.session) {
    console.error('Could not exchange the student login link for a session.');
    return respond(500, { error: 'login_unavailable' });
  }

  return respond(200, {
    access_token: sessionData.session.access_token,
    refresh_token: sessionData.session.refresh_token,
  });
});
