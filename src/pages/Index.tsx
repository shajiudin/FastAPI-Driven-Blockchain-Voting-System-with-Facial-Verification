import { Navigate } from 'react-router-dom';

const Index = () => {
  // Redirect to dashboard - authentication is handled by App layout
  return <Navigate to="/dashboard" replace />;
};

export default Index;
