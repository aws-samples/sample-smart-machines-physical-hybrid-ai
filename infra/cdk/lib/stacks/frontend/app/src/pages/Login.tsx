import { useState } from "react";
import { signInWithRedirect, signIn, confirmSignIn } from "aws-amplify/auth";
import {
  Box,
  Button,
  Container,
  FormField,
  Header,
  Input,
  SpaceBetween,
  StatusIndicator,
} from "@cloudscape-design/components";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [needsNewPassword, setNeedsNewPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleMidway = () => {
    signInWithRedirect({ provider: { custom: "AmazonFederate" } });
  };

  const handleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const result = await signIn({ username: email, password });
      if (result.nextStep?.signInStep === "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED") {
        setNeedsNewPassword(true);
      }
    } catch (e: any) {
      setError(e.message || "Sign in failed");
    }
    setLoading(false);
  };

  const handleNewPassword = async () => {
    setError(null);
    setLoading(true);
    try {
      await confirmSignIn({ challengeResponse: newPassword });
    } catch (e: any) {
      setError(e.message || "Password change failed");
    }
    setLoading(false);
  };

  return (
    <div style={{ display: "flex", justifyContent: "center", paddingTop: "15vh" }}>
      <div style={{ width: 400 }}>
        <SpaceBetween size="l">
          <Box textAlign="center">
            <Box variant="h1">AWS Smart Machines</Box>
            <Box variant="p" color="text-body-secondary">Hybrid AI for Industrial Equipment</Box>
          </Box>

          {!needsNewPassword ? (
            <>
              {/* Midway SSO */}
              <Container>
                <SpaceBetween size="s">
                  <Box variant="h3" textAlign="center">Amazon SSO</Box>
                  <Button onClick={handleMidway} variant="primary" fullWidth>
                    Sign in with Midway
                  </Button>
                </SpaceBetween>
              </Container>

              <Box textAlign="center" color="text-body-secondary">— or —</Box>

              {/* Email / Password */}
              <Container>
                <SpaceBetween size="s">
                  <Box variant="h3" textAlign="center">Email & Password</Box>
                  <FormField label="Email">
                    <Input
                      value={email}
                      onChange={({ detail }) => setEmail(detail.value)}
                      type="email"
                      placeholder="user@example.com"
                    />
                  </FormField>
                  <FormField label="Password">
                    <Input
                      value={password}
                      onChange={({ detail }) => setPassword(detail.value)}
                      type="password"
                      onKeyDown={({ detail }) => { if (detail.key === "Enter") handleSignIn(); }}
                    />
                  </FormField>
                  {error && <StatusIndicator type="error">{error}</StatusIndicator>}
                  <Button onClick={handleSignIn} loading={loading} fullWidth>
                    Sign in
                  </Button>
                </SpaceBetween>
              </Container>
            </>
          ) : (
            /* New password required (first login) */
            <Container>
              <SpaceBetween size="s">
                <Box variant="h3" textAlign="center">Set New Password</Box>
                <Box variant="p" color="text-body-secondary" textAlign="center">
                  This is your first login. Please set a new password.
                </Box>
                <FormField label="New Password">
                  <Input
                    value={newPassword}
                    onChange={({ detail }) => setNewPassword(detail.value)}
                    type="password"
                    onKeyDown={({ detail }) => { if (detail.key === "Enter") handleNewPassword(); }}
                  />
                </FormField>
                {error && <StatusIndicator type="error">{error}</StatusIndicator>}
                <Button onClick={handleNewPassword} loading={loading} variant="primary" fullWidth>
                  Set Password & Sign In
                </Button>
              </SpaceBetween>
            </Container>
          )}
        </SpaceBetween>
      </div>
    </div>
  );
}
