import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getClientById } from '../services/database';
import { ClientModal } from './ClientModal';

export const CreateClient: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const existing = id ? getClientById(id) : null;

  return (
    <ClientModal
      isOpen={true}
      clientToEdit={existing}
      onClose={() => navigate('/dashboard/clients')}
      onClientSaved={() => navigate('/dashboard/clients')}
    />
  );
};

export default CreateClient;
