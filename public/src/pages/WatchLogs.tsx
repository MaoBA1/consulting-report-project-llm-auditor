import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Container,
  Title,
  Text,
  Badge,
  Card,
  Stack,
  Group,
  Anchor,
  ScrollArea,
  Loader,
  Center,
} from '@mantine/core';

interface LogEntry {
  user: string;
  prompt: string;
  explanation: string;
  timestamp: string;
}

export default function WatchLogs() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/logs')
      .then((r) => r.json())
      .then((data) => setLogs(data.reverse()))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Container size='md' py='xl'>
      <Group justify='space-between' mb='lg'>
        <Title order={2}>Security Audit Logs</Title>
        <Anchor component={Link} to='/' size='sm'>
          ← Back to report generator
        </Anchor>
      </Group>

      {loading && (
        <Center mt='xl'>
          <Loader />
        </Center>
      )}

      {!loading && logs.length === 0 && (
        <Text c='dimmed' ta='center' mt='xl'>
          No malicious activity detected yet.
        </Text>
      )}

      <Stack gap='md'>
        {logs.map((log, i) => {
          const isUser = log.user !== 'llm';
          return (
            <Card key={i} radius='md' withBorder padding='lg'>
              <Group justify='space-between' mb='xs'>
                <Badge color={isUser ? 'red' : 'orange'} variant='filled'>
                  {isUser ? 'USER INJECTION' : 'LLM OUTPUT VIOLATION'}
                </Badge>
                <Text size='xs' c='dimmed'>
                  {new Date(log.timestamp).toLocaleString()}
                </Text>
              </Group>

              <Group gap='xs' mb='sm'>
                <Text size='sm' fw={600}>
                  {isUser ? 'IP:' : 'Source:'}
                </Text>
                <Text size='sm' c='dimmed' ff='monospace'>
                  {log.user}
                </Text>
              </Group>

              <Text size='sm' fw={600} mb={4}>
                Prompt / Response:
              </Text>
              <ScrollArea.Autosize mah={120} mb='sm'>
                <Text
                  size='sm'
                  c='dimmed'
                  style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
                >
                  {log.prompt}
                </Text>
              </ScrollArea.Autosize>

              <Text size='sm' fw={600} mb={4}>
                Auditor explanation:
              </Text>
              <Text size='sm' c='yellow.4'>
                {log.explanation}
              </Text>
            </Card>
          );
        })}
      </Stack>
    </Container>
  );
}
