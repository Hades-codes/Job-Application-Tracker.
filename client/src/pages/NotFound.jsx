import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { PageContainer } from '../components/layout';
import { Button, Card, CardContent, EmptyState } from '../components/ui';

export default function NotFound() {
  return (
    <PageContainer>
      <Card>
        <CardContent>
          <EmptyState
            icon={FileQuestion}
            title="Page not found"
            description="The page you are looking for does not exist in JobTrack."
            action={
              <Link to="/">
                <Button variant="primary">Back to Dashboard</Button>
              </Link>
            }
          />
        </CardContent>
      </Card>
    </PageContainer>
  );
}
