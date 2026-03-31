import { useState } from 'react';
import { useNemoWallet } from '@/contexts/NemoWalletContext';
import { useNavigate } from 'react-router-dom';

export default function WalletSetupPage() {
  const navigate = useNavigate();
  const { createWallet, importWallet, unlockWallet, isUnlocked, walletExists } = useNemoWallet();
  
  const [mode, setMode] = useState<'create' | 'import' | 'unlock'>('create');
  const [step, setStep] = useState(1);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mnemonic, setMnemonic] = useState('');
  const [generatedMnemonic, setGeneratedMnemonic] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showMnemonic, setShowMnemonic] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // If wallet exists and is unlocked, redirect to dashboard
  if (walletExists && isUnlocked) {
    navigate('/dashboard');
    return null;
  }

  // If wallet exists but locked, show unlock screen
  if (walletExists && !isUnlocked) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        paddingTop: '96px', 
        paddingBottom: '48px', 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      }}>
        <div style={{ maxWidth: '480px', margin: '0 auto', padding: '0 16px' }}>
          <div style={{ 
            backgroundColor: 'rgba(255, 255, 255, 0.95)', 
            backdropFilter: 'blur(20px)',
            borderRadius: '24px', 
            padding: '48px',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)'
          }}>
            <div style={{ textAlign: 'center', marginBottom: '32px' }}>
              <div style={{ 
                width: '80px', 
                height: '80px', 
                borderRadius: '20px', 
                margin: '0 auto 20px', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                boxShadow: '0 10px 30px rgba(102, 126, 234, 0.4)'
              }}>
                <span style={{ fontSize: '40px' }}>🔐</span>
              </div>
              <h2 style={{ 
                fontSize: '32px', 
                fontWeight: 'bold', 
                marginBottom: '12px', 
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}>
                Welcome Back!
              </h2>
              <p style={{ color: '#6B7280' }}>Enter your password to unlock your wallet</p>
            </div>

            {error && (
              <div style={{ 
                padding: '12px', 
                borderRadius: '12px', 
                backgroundColor: '#FEE2E2', 
                color: '#DC2626',
                marginBottom: '20px',
                textAlign: 'center'
              }}>
                {error}
              </div>
            )}

            <form onSubmit={async (e) => {
              e.preventDefault();
              setLoading(true);
              setError('');
              try {
                await unlockWallet(password);
                navigate('/dashboard');
              } catch (err: any) {
                setError(err.message || 'Failed to unlock wallet');
              } finally {
                setLoading(false);
              }
            }}>
              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      paddingRight: '60px',
                      borderRadius: '12px',
                      border: '2px solid #E5E7EB',
                      fontSize: '16px',
                      outline: 'none'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#667eea',
                      border: 'none',
                      background: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    {showPassword ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '16px',
                  borderRadius: '12px',
                  fontWeight: '700',
                  color: 'white',
                  background: loading ? '#9CA3AF' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  border: 'none',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontSize: '18px',
                  boxShadow: '0 10px 30px rgba(102, 126, 234, 0.4)'
                }}
              >
                {loading ? '🔓 Unlocking...' : '🔓 Unlock Wallet'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Wallet creation/import flow
  const handleCreateWallet = async () => {
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
      setError('Password must contain uppercase, lowercase, and numbers');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const result = await createWallet(password, 12);
      setGeneratedMnemonic(result.mnemonic);
      setStep(2);
    } catch (err: any) {
      setError(err.message || 'Failed to create wallet');
    } finally {
      setLoading(false);
    }
  };

  const handleImportWallet = async () => {
    if (!mnemonic.trim()) {
      setError('Please enter your recovery phrase');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await importWallet(mnemonic.trim(), password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Failed to import wallet');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      paddingTop: '96px', 
      paddingBottom: '48px', 
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    }}>
      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '0 16px' }}>
        <div style={{ 
          backgroundColor: 'rgba(255, 255, 255, 0.95)', 
          backdropFilter: 'blur(20px)',
          borderRadius: '24px', 
          padding: '48px',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)'
        }}>
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <div style={{ 
              width: '80px', 
              height: '80px', 
              borderRadius: '20px', 
              margin: '0 auto 20px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              boxShadow: '0 10px 30px rgba(102, 126, 234, 0.4)'
            }}>
              <span style={{ fontSize: '40px' }}>🦊</span>
            </div>
            <h2 style={{ 
              fontSize: '32px', 
              fontWeight: 'bold', 
              marginBottom: '12px', 
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              Nemo Wallet
            </h2>
            <p style={{ color: '#6B7280' }}>Your gateway to Web3</p>
          </div>

          {/* Mode Selection */}
          {step === 1 && (
            <>
              <div style={{ 
                display: 'flex', 
                gap: '12px', 
                marginBottom: '32px', 
                padding: '6px', 
                borderRadius: '16px', 
                background: 'linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)'
              }}>
                <button
                  type="button"
                  onClick={() => setMode('create')}
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '12px',
                    fontWeight: '600',
                    border: 'none',
                    cursor: 'pointer',
                    background: mode === 'create' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'transparent',
                    color: mode === 'create' ? 'white' : '#6B7280',
                    boxShadow: mode === 'create' ? '0 4px 15px rgba(102, 126, 234, 0.4)' : 'none'
                  }}
                >
                  Create New
                </button>
                <button
                  type="button"
                  onClick={() => setMode('import')}
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '12px',
                    fontWeight: '600',
                    border: 'none',
                    cursor: 'pointer',
                    background: mode === 'import' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'transparent',
                    color: mode === 'import' ? 'white' : '#6B7280',
                    boxShadow: mode === 'import' ? '0 4px 15px rgba(102, 126, 234, 0.4)' : 'none'
                  }}
                >
                  Import Existing
                </button>
              </div>

              {error && (
                <div style={{ 
                  padding: '12px', 
                  borderRadius: '12px', 
                  backgroundColor: '#FEE2E2', 
                  color: '#DC2626',
                  marginBottom: '20px',
                  textAlign: 'center'
                }}>
                  {error}
                </div>
              )}

              {mode === 'import' && (
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>
                    Recovery Phrase (12 or 24 words)
                  </label>
                  <textarea
                    placeholder="Enter your recovery phrase separated by spaces"
                    value={mnemonic}
                    onChange={(e) => setMnemonic(e.target.value)}
                    rows={4}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      borderRadius: '12px',
                      border: '2px solid #E5E7EB',
                      fontSize: '14px',
                      outline: 'none',
                      fontFamily: 'monospace',
                      resize: 'none'
                    }}
                  />
                </div>
              )}

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a strong password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      paddingRight: '60px',
                      borderRadius: '12px',
                      border: '2px solid #E5E7EB',
                      fontSize: '16px',
                      outline: 'none'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#667eea',
                      border: 'none',
                      background: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    {showPassword ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
                <p style={{ fontSize: '12px', color: '#6B7280', marginTop: '4px' }}>
                  Must be 8+ characters with uppercase, lowercase, and numbers
                </p>
              </div>

              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>
                  Confirm Password
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    borderRadius: '12px',
                    border: '2px solid #E5E7EB',
                    fontSize: '16px',
                    outline: 'none'
                  }}
                />
              </div>

              <button
                onClick={mode === 'create' ? handleCreateWallet : handleImportWallet}
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '16px',
                  borderRadius: '12px',
                  fontWeight: '700',
                  color: 'white',
                  background: loading ? '#9CA3AF' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  border: 'none',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontSize: '18px',
                  boxShadow: '0 10px 30px rgba(102, 126, 234, 0.4)'
                }}
              >
                {loading ? '⏳ Processing...' : mode === 'create' ? '✨ Create Wallet' : '📥 Import Wallet'}
              </button>
            </>
          )}

          {/* Step 2: Show Recovery Phrase */}
          {step === 2 && generatedMnemonic && (
            <>
              <div style={{ marginBottom: '24px', padding: '20px', borderRadius: '16px', backgroundColor: '#FEF3C7', border: '2px solid #F59E0B' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                  <span style={{ fontSize: '24px' }}>⚠️</span>
                  <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#92400E' }}>
                    Save Your Recovery Phrase
                  </h3>
                </div>
                <p style={{ fontSize: '14px', color: '#92400E' }}>
                  Write down these 12 words in order and store them safely. You'll need them to recover your wallet.
                </p>
              </div>

              <div style={{ 
                padding: '24px', 
                borderRadius: '16px', 
                backgroundColor: '#F3F4F6',
                marginBottom: '24px',
                position: 'relative'
              }}>
                <div style={{ 
                  filter: showMnemonic ? 'none' : 'blur(8px)',
                  userSelect: showMnemonic ? 'text' : 'none'
                }}>
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(3, 1fr)', 
                    gap: '12px',
                    fontFamily: 'monospace',
                    fontSize: '14px'
                  }}>
                    {generatedMnemonic.split(' ').map((word, index) => (
                      <div key={index} style={{ 
                        padding: '12px', 
                        borderRadius: '8px', 
                        backgroundColor: 'white',
                        border: '2px solid #E5E7EB'
                      }}>
                        <span style={{ color: '#9CA3AF', marginRight: '8px' }}>{index + 1}.</span>
                        <span style={{ color: '#374151', fontWeight: '600' }}>{word}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {!showMnemonic && (
                  <div style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)'
                  }}>
                    <button
                      onClick={() => setShowMnemonic(true)}
                      style={{
                        padding: '12px 24px',
                        borderRadius: '12px',
                        fontWeight: '600',
                        color: 'white',
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        border: 'none',
                        cursor: 'pointer',
                        boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)'
                      }}
                    >
                      👁️ Reveal Phrase
                    </button>
                  </div>
                )}
              </div>

              <button
                onClick={() => copyToClipboard(generatedMnemonic)}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '12px',
                  fontWeight: '600',
                  color: '#667eea',
                  backgroundColor: 'white',
                  border: '2px solid #667eea',
                  cursor: 'pointer',
                  marginBottom: '16px'
                }}
              >
                📋 Copy to Clipboard
              </button>

              <button
                onClick={() => navigate('/dashboard')}
                style={{
                  width: '100%',
                  padding: '16px',
                  borderRadius: '12px',
                  fontWeight: '700',
                  color: 'white',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '18px',
                  boxShadow: '0 10px 30px rgba(102, 126, 234, 0.4)'
                }}
              >
                ✅ I've Saved My Phrase
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
