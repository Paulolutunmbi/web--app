import React, { useEffect, useState } from 'react';
import { User, PromoCode } from '@/api/entities';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function PostRegisterPage() {
    const navigate = useNavigate();
    const [status, setStatus] = useState("Finalizando o seu registo...");

    useEffect(() => {
        const finalizeRegistration = async () => {
            const userType = localStorage.getItem('user_type_selection');
            const companyDataString = localStorage.getItem('company_data');
            const affiliateCode = localStorage.getItem('affiliate_code');

            if (!userType) {
                navigate(createPageUrl('Dashboard'));
                return;
            }

            try {
                const user = await User.me(); // Get the newly created user
                const updateData = { 
                  roles: [userType],
                  approved_roles: ['customer'] // A função 'customer' é sempre aprovada
                };
                
                // Se há dados da empresa, adicionar aos dados do usuário
                if (companyDataString) {
                    const companyData = JSON.parse(companyDataString);
                    updateData.company_name = companyData.company_name;
                    updateData.nif = companyData.nif;
                    updateData.commercial_data_awaiting_approval = true;
                }

                // Se foi referido, guardar a informação e criar código de desconto
                if (affiliateCode) {
                    updateData.referred_by = affiliateCode;
                }

                await User.updateMyUserData(updateData);
                
                // Criar código de desconto se aplicável
                if (affiliateCode) {
                    await PromoCode.create({
                        code: `BEMVINDO-${user.id.slice(-6).toUpperCase()}`,
                        description: `Desconto de 1ª compra para ${user.email}`,
                        discount_type: 'percentage',
                        value: 5,
                        new_users_only: true,
                        usage_limit: 1,
                        is_active: true
                    });
                }
                
                // Limpar localStorage
                localStorage.removeItem('user_type_selection');
                localStorage.removeItem('company_data');
                localStorage.removeItem('affiliate_code');
                
                setStatus("Registo completo! A redirecionar para o seu painel...");
                setTimeout(() => navigate(createPageUrl('Dashboard')), 2000);

            } catch (error) {
                console.error("Erro ao finalizar o registo:", error);
                setStatus("Ocorreu um erro. Por favor, tente novamente a partir das Configurações.");
                setTimeout(() => navigate(createPageUrl('Settings')), 3000);
            }
        };

        finalizeRegistration();
    }, [navigate]);

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <div className="text-center p-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-6"></div>
                <h1 className="text-2xl font-semibold text-gray-800">{status}</h1>
            </div>
        </div>
    );
}