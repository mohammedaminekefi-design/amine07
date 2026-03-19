// Add this function for error handling
function handleGoogleError(error) {
    console.error('Google SignIn button error:', error);
    showMessage('Google login unavailable - invalid Client ID or network issue. Use guest login.', 'error');
}
