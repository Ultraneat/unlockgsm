/**
 * NextGenUnlockGSM Universal Neural Translation Matrix
 * Contains 100% comprehensive translations for every UI element, dashboard,
 * service description, error, tooltip, and technical GSM terminology.
 */

import { LanguageCode } from './types';

export interface TranslationEntry {
  en: string;
  es: string;
  pt: string;
  ar: string;
}

export const UNIVERSAL_DICTIONARY: Record<string, TranslationEntry> = {
  // ----------------------------------------------------
  // 1. TOP HEADER & MAIN NAVIGATION
  // ----------------------------------------------------
  "Accueil": { en: "Home", es: "Inicio", pt: "Início", ar: "الرئيسية" },
  "Page d'Accueil": { en: "Home Page", es: "Página de Inicio", pt: "Página Inicial", ar: "الصفحة الرئيسية" },
  "Catalogue": { en: "Catalog", es: "Catálogo", pt: "Catálogo", ar: "الكتالوج" },
  "Catalogue & Tarifs": { en: "Catalog & Pricing", es: "Catálogo y Tarifas", pt: "Catálogo e Preços", ar: "الكتالوج والأسعار" },
  "Catalogue Déblocages": { en: "Unlocking Catalog", es: "Catálogo de Desbloqueo", pt: "Catálogo de Desbloqueio", ar: "كتالوج فتح القفل" },
  "Vérificateur IMEI": { en: "IMEI Checker", es: "Verificador de IMEI", pt: "Verificador de IMEI", ar: "فاحص IMEI" },
  "Vérificateur IMEI Direct": { en: "Direct IMEI Checker", es: "Verificador Directo IMEI", pt: "Verificador Direto IMEI", ar: "فاحص IMEI المباشر" },
  "Schémas & Drivers": { en: "Schematics & Drivers", es: "Esquemas y Controladores", pt: "Esquemas e Drivers", ar: "المخططات والتعريفات" },
  "Schémas & Drivers EDL": { en: "Schematics & EDL Drivers", es: "Esquemas y Controladores EDL", pt: "Esquemas e Drivers EDL", ar: "مخططات وتعريفات EDL" },
  "Schémathèque & TestPoint EDL": { en: "Schematics & EDL TestPoints", es: "Esquemas y TestPoints EDL", pt: "Esquemas e TestPoints EDL", ar: "مخططات ونقاط فحص EDL" },
  "Mes Commandes": { en: "My Orders", es: "Mis Pedidos", pt: "Meus Pedidos", ar: "طلباتي" },
  "Historique des Commandes": { en: "Order History", es: "Historial de Pedidos", pt: "Histórico de Pedidos", ar: "سجل الطلبات" },
  "Mes Commandes & Historique GSM": { en: "My Orders & GSM History", es: "Mis Pedidos e Historial GSM", pt: "Meus Pedidos e Histórico GSM", ar: "طلباتي وسجل GSM" },
  "Conseiller & Support 24/7": { en: "Advisor & 24/7 Support", es: "Asesor y Soporte 24/7", pt: "Consultor e Suporte 24/7", ar: "المستشار والدعم 24/7" },
  "Support & Assistance GSM": { en: "GSM Support & Help", es: "Soporte y Ayuda GSM", pt: "Suporte e Ajuda GSM", ar: "دعم ومساعدة GSM" },
  "Mon Portefeuille": { en: "My Wallet", es: "Mi Billetera", pt: "Minha Carteira", ar: "محفظتي" },
  "Mon Profil & Solde": { en: "My Profile & Balance", es: "Mi Perfil y Saldo", pt: "Meu Perfil e Saldo", ar: "ملفي الشخصي والرصيد" },
  "Mon Profil & Sécurité": { en: "My Profile & Security", es: "Mi Perfil y Seguridad", pt: "Meu Perfil e Segurança", ar: "الملف الشخصي والأمان" },
  "Mon Profil & Coordonnées": { en: "My Profile & Contact", es: "Mi Perfil y Contacto", pt: "Meu Perfil e Contato", ar: "ملفي الشخصي وبياناتي" },
  "Solde Portefeuille": { en: "Wallet Balance", es: "Saldo de Billetera", pt: "Saldo da Carteira", ar: "رصيد المحفظة" },
  "Solde actuel": { en: "Current Balance", es: "Saldo actual", pt: "Saldo atual", ar: "الرصيد الحالي" },
  "Solde": { en: "Balance", es: "Saldo", pt: "Saldo", ar: "الرصيد" },
  "Recharger": { en: "Top Up", es: "Recargar", pt: "Recarregar", ar: "شحن" },
  "Recharger le Wallet": { en: "Top Up Wallet", es: "Recargar Billetera", pt: "Recarregar Carteira", ar: "شحن المحفظة" },
  "Recharger via Feexpay": { en: "Top Up via Feexpay", es: "Recargar vía Feexpay", pt: "Recarregar via Feexpay", ar: "شحن عبر Feexpay" },
  "Recharger mon compte": { en: "Top up my account", es: "Recargar mi cuenta", pt: "Recarregar minha conta", ar: "شحن حسابي" },
  "Connexion": { en: "Sign In", es: "Iniciar Sesión", pt: "Entrar", ar: "تسجيل الدخول" },
  "S'inscrire": { en: "Sign Up", es: "Registrarse", pt: "Cadastrar", ar: "إنشاء حساب" },
  "Se connecter": { en: "Sign In", es: "Iniciar sesión", pt: "Entrar", ar: "تسجيل الدخول" },
  "Se déconnecter": { en: "Sign Out", es: "Cerrar Sesión", pt: "Sair", ar: "تسجيل الخروج" },
  "Rôle Connecté": { en: "Connected Role", es: "Rol Conectado", pt: "Função Conectada", ar: "الدور المتصل" },
  "ACTIF": { en: "ACTIVE", es: "ACTIVO", pt: "ATIVO", ar: "نشط" },
  "Changer de devise": { en: "Change Currency", es: "Cambiar Moneda", pt: "Mudar Moeda", ar: "تغيير العملة" },
  "Langue": { en: "Language", es: "Idioma", pt: "Idioma", ar: "اللغة" },
  "Langue / Language": { en: "Language", es: "Idioma", pt: "Idioma", ar: "اللغة" },
  "Accéder à votre compte": { en: "Access your account", es: "Acceder a su cuenta", pt: "Acessar sua conta", ar: "الوصول إلى حسابك" },

  // Role Badges
  "Super Administrateur": { en: "Super Administrator", es: "Superadministrador", pt: "Superadministrador", ar: "المشرف العام" },
  "Admin Responsable": { en: "Manager Admin", es: "Administrador Gerente", pt: "Administrador Gerente", ar: "المدير المسؤول" },
  "Technicien Atelier PRO": { en: "PRO Workshop Technician", es: "Técnico de Taller PRO", pt: "Técnico de Oficina PRO", ar: "فني ورشة محترف" },
  "Client Standard": { en: "Standard Client", es: "Cliente Estándar", pt: "Cliente Padrão", ar: "عميل عادي" },
  "Visiteur Invité": { en: "Guest Visitor", es: "Visitante Invitado", pt: "Visitante Convidado", ar: "زائر ضيف" },

  // ----------------------------------------------------
  // 2. CLIENT DASHBOARD
  // ----------------------------------------------------
  "Tableau de Bord Client": { en: "Client Dashboard", es: "Panel del Cliente", pt: "Painel do Cliente", ar: "لوحة تحكم العميل" },
  "Mon Espace": { en: "My Space", es: "Mi Espacio", pt: "Meu Espaço", ar: "مساحتي" },
  "Diagnostic Gratuit IMEI": { en: "Free IMEI Diagnostic", es: "Diagnóstico IMEI Gratis", pt: "Diagnóstico IMEI Grátis", ar: "تشخيص IMEI مجاني" },
  "Commander un Déblocage": { en: "Order an Unlock", es: "Solicitar Desbloqueo", pt: "Pedir Desbloqueio", ar: "طلب فتح قفل" },
  "Mes Déblocages": { en: "My Unlocks", es: "Mis Desbloqueos", pt: "Meus Desbloqueios", ar: "عمليات فتح القفل" },
  "Mon Solde & Paiements": { en: "My Balance & Payments", es: "Mi Saldo y Pagos", pt: "Meu Saldo e Pagamentos", ar: "رصيدي والمدفوعات" },
  "Assistance Client 24/7": { en: "24/7 Customer Support", es: "Atención al Cliente 24/7", pt: "Suporte ao Cliente 24/7", ar: "دعم العملاء 24/7" },
  "Garantie Satisfait ou Remboursé": { en: "Money-Back Guarantee", es: "Garantía de Devolución", pt: "Garantia de Reembolso", ar: "ضمان استرداد الأموال" },
  "Plateforme Officielle Certifiée": { en: "Certified Official Platform", es: "Plataforma Oficial Certificada", pt: "Plataforma Oficial Certificada", ar: "منصة رسمية معتمدة" },
  "Débloquez votre smartphone en toute simplicité.": { en: "Unlock your smartphone with ease.", es: "Desbloquee su smartphone fácilmente.", pt: "Desbloqueie seu smartphone facilmente.", ar: "افتح قفل هاتفك بكل سهولة." },
  "Tester mon IMEI Gratuitement": { en: "Test my IMEI for Free", es: "Probar mi IMEI Gratis", pt: "Testar meu IMEI Grátis", ar: "فحص IMEI مجاناً" },
  "Voir tous les tarifs": { en: "View all rates", es: "Ver todas las tarifas", pt: "Ver todos os preços", ar: "عرض جميع الأسعار" },
  "Déblocages Effectués": { en: "Completed Unlocks", es: "Desbloqueos Realizados", pt: "Desbloqueios Concluídos", ar: "عمليات الفتح المنفذة" },
  "Assistance Rapide": { en: "Quick Help", es: "Ayuda Rápida", pt: "Ajuda Rápida", ar: "مساعدة سريعة" },
  "Technicien Disponible": { en: "Technician Available", es: "Técnico Disponible", pt: "Técnico Disponível", ar: "فني متاح الآن" },
  "Discuter": { en: "Chat", es: "Chatear", pt: "Conversar", ar: "محادثة" },
  "Dernier Déblocage Commandé": { en: "Last Ordered Unlock", es: "Último Desbloqueo Solicitado", pt: "Último Desbloqueio Pedido", ar: "آخر طلب فتح قفل" },
  "Dernière Commande Réalisée": { en: "Last Order Placed", es: "Último Pedido Realizado", pt: "Último Pedido Realizado", ar: "آخر طلب مكتمل" },
  "Voir toutes mes commandes →": { en: "View all my orders →", es: "Ver todos mis pedidos →", pt: "Ver todos os meus pedidos →", ar: "عرض جميع طلباتي ←" },
  "Voir tous mes déblocages →": { en: "View all my unlocks →", es: "Ver todos mis desbloqueos →", pt: "Ver todos meus desbloqueios →", ar: "عرض جميع طلباتي ←" },
  "Terminé avec succès": { en: "Successfully completed", es: "Completado con éxito", pt: "Concluído com sucesso", ar: "اكتمل بنجاح" },
  "Traitement en cours (2-6 min)": { en: "Processing (2-6 min)", es: "En proceso (2-6 min)", pt: "Processando (2-6 min)", ar: "جارٍ المعالجة (2-6 دقائق)" },
  "Votre Code de Déblocage NCK :": { en: "Your NCK Unlock Code:", es: "Su Código de Desbloqueo NCK:", pt: "Seu Código de Desbloqueio NCK:", ar: "كود فتح القفل NCK الخاص بك:" },
  "Calcul du code en cours...": { en: "Calculating code...", es: "Calculando código...", pt: "Calculando código...", ar: "جارٍ حساب الكود..." },
  "Aucun déblocage pour le moment": { en: "No unlock orders yet", es: "Sin pedidos de desbloqueo aún", pt: "Nenhum pedido de desbloqueio ainda", ar: "لا توجد طلبات بعد" },
  "Tester mon téléphone": { en: "Test my phone", es: "Probar mi teléfono", pt: "Testar meu celular", ar: "فحص هاتفي" },
  "Ouvrir le Chat d'Aide": { en: "Open Help Chat", es: "Abrir Chat de Ayuda", pt: "Abrir Chat de Ajuda", ar: "فتح محادثة الدعم" },

  // ----------------------------------------------------
  // 3. TECHNICIAN DASHBOARD
  // ----------------------------------------------------
  "Espace Technicien": { en: "Technician Space", es: "Espacio de Técnico", pt: "Espaço do Técnico", ar: "مساحة الفني" },
  "Atelier Technicien PRO": { en: "PRO Technician Workshop", es: "Taller Técnico PRO", pt: "Oficina de Técnico PRO", ar: "ورشة الفني المحترف" },
  "Atelier Pro": { en: "Pro Workshop", es: "Taller Pro", pt: "Oficina Pro", ar: "الورشة الاحترافية" },
  "Diagnostiqueur TAC": { en: "TAC Diagnostics", es: "Diagnóstico TAC", pt: "Diagnóstico TAC", ar: "تشخيص TAC" },
  "Services & Licences (-15% PRO)": { en: "Services & Licenses (-15% PRO)", es: "Servicios y Licencias (-15% PRO)", pt: "Serviços e Licenças (-15% PRO)", ar: "الخدمات والتراخيص (خصم 15% للمحترفين)" },
  "Historique Atelier": { en: "Workshop History", es: "Historial de Taller", pt: "Histórico da Oficina", ar: "سجل الورشة" },
  "Banque & Dépôts": { en: "Banking & Deposits", es: "Banco y Depósitos", pt: "Banco e Depósitos", ar: "البنك والإيداعات" },
  "Schémathèque EDL": { en: "EDL Schematics", es: "Esquemas EDL", pt: "Esquemas EDL", ar: "مخططات EDL" },
  "IA Conseiller Atelier": { en: "Workshop AI Advisor", es: "Asesor IA de Taller", pt: "Consultor IA de Oficina", ar: "مستشار الذكاء الاصطناعي للورشة" },
  "Espace Technicien Réparateur GSM": { en: "GSM Repair Technician Hub", es: "Centro de Técnicos Reparadores GSM", pt: "Central de Técnicos de Reparo GSM", ar: "مركز فنيي صيانة GSM" },
  "Bénéficiez de 15% de réduction automatique sur toutes les activations d'outils (UnlockTool, Chimera, Pandora, DFT Pro) et déblocages réseau.": {
    en: "Enjoy an automatic 15% discount on all tool activations (UnlockTool, Chimera, Pandora, DFT Pro) and network unlocks.",
    es: "Disfrute de un 15% de descuento automático en todas las activaciones de herramientas (UnlockTool, Chimera, Pandora, DFT Pro) y desbloqueos de red.",
    pt: "Aproveite um desconto automático de 15% em todas as ativações de ferramentas (UnlockTool, Chimera, Pandora, DFT Pro) e desbloqueios de rede.",
    ar: "استفد من خصم تلقائي 15% على جميع تفعيلات البرامج (UnlockTool, Chimera, Pandora, DFT Pro) وفتح شبكات الهواتف."
  },
  "Statut Compte": { en: "Account Status", es: "Estado de la Cuenta", pt: "Status da Conta", ar: "حالة الحساب" },
  "Remise PRO Activée (-15%)": { en: "PRO Discount Active (-15%)", es: "Descuento PRO Activo (-15%)", pt: "Desconto PRO Ativo (-15%)", ar: "خصم المحترفين نشط (-15%)" },
  "Licences & Outils Disponibles": { en: "Available Licenses & Tools", es: "Licencias y Herramientas Disponibles", pt: "Licenças e Ferramentas Disponíveis", ar: "التراخيص والأدوات المتاحة" },
  "Clé d'activation prête": { en: "Activation key ready", es: "Clave de activación lista", pt: "Chave de ativação pronta", ar: "كود التفعيل جاهز" },
  "Copier la clé": { en: "Copy key", es: "Copiar clave", pt: "Copiar chave", ar: "نسخ المفتاح" },
  "Clé copiée !": { en: "Key copied!", es: "¡Clave copiada!", pt: "Chave copiada!", ar: "تم نسخ المفتاح!" },
  "Acheter une licence": { en: "Buy a license", es: "Comprar una licencia", pt: "Comprar uma licença", ar: "شراء ترخيص" },
  "Points Test EDL & Boardviews": { en: "EDL TestPoints & Boardviews", es: "Puntos Test EDL y Boardviews", pt: "Pontos Teste EDL e Boardviews", ar: "نقاط فحص EDL ومخططات اللوحات" },
  "Consulter la schémathèque": { en: "Explore schematics", es: "Explorar esquemas", pt: "Explorar esquemas", ar: "تصفح المخططات" },

  // ----------------------------------------------------
  // 4. MANAGER & ADMIN DASHBOARD
  // ----------------------------------------------------
  "Espace Manager": { en: "Manager Space", es: "Espacio del Gerente", pt: "Espaço do Gerente", ar: "مساحة المدير" },
  "Supervision Manager": { en: "Manager Supervision", es: "Supervisión del Gerente", pt: "Supervisão do Gerente", ar: "إشراف المدير" },
  "Super Admin": { en: "Super Admin", es: "Superadministrador", pt: "Superadministrador", ar: "المشرف العام" },
  "Administration Générale": { en: "General Administration", es: "Administración General", pt: "Administração Geral", ar: "الإدارة العامة" },
  "Panneau de Connaissances": { en: "Knowledge Panel", es: "Panel de Conocimiento", pt: "Painel de Conhecimento", ar: "لوحة المعرفة" },
  "Base de Connaissances": { en: "Knowledge Base", es: "Base de Conocimientos", pt: "Base de Conhecimento", ar: "قاعدة المعرفة" },
  "Gestion Utilisateurs & Soldes": { en: "Users & Balance Management", es: "Gestión de Usuarios y Saldos", pt: "Gestão de Usuários e Saldos", ar: "إدارة المستخدمين والأرصدة" },
  "Synchronisation Supabase": { en: "Supabase Sync", es: "Sincronización Supabase", pt: "Sincronização Supabase", ar: "مزامنة Supabase" },
  "Fournisseurs Grossistes": { en: "Wholesale Providers", es: "Proveedores Mayoristas", pt: "Fornecedores Atacadistas", ar: "الموردون المعتمدون" },
  "Vue Globale KPIs": { en: "Global KPIs Overview", es: "Vista Global de KPIs", pt: "Visão Global de KPIs", ar: "نظرة عامة على المؤشرات الرئيسية" },
  "Gestion des Utilisateurs": { en: "User Management", es: "Gestión de Usuarios", pt: "Gestão de Usuários", ar: "إدارة المستخدمين" },
  "Validation des Commandes": { en: "Order Validation", es: "Validación de Pedidos", pt: "Validação de Pedidos", ar: "التحقق من الطلبات" },
  "Gestion des Services & Tarifs": { en: "Services & Pricing Management", es: "Gestión de Servicios y Tarifas", pt: "Gestão de Serviços e Preços", ar: "إدارة الخدمات والأسعار" },
  "Configuration Plateforme & APIs": { en: "Platform & APIs Settings", es: "Configuración de Plataforma y APIs", pt: "Configurações da Plataforma e APIs", ar: "إعدادات المنصة وواجهات API" },
  "Chiffre d'Affaires Total": { en: "Total Revenue", es: "Ingresos Totales", pt: "Receita Total", ar: "إجمالي الإيرادات" },
  "Solde Total Utilisateurs": { en: "Total Users Balance", es: "Saldo Total de Usuarios", pt: "Saldo Total de Usuários", ar: "إجمالي أرصدة المستخدمين" },
  "Commandes Traitées": { en: "Processed Orders", es: "Pedidos Procesados", pt: "Pedidos Processados", ar: "الطلبات المعالجة" },
  "Taux de Succès Global": { en: "Overall Success Rate", es: "Tasa Global de Éxito", pt: "Taxa Global de Sucesso", ar: "معدل النجاح الكلي" },
  "Ajouter un Utilisateur": { en: "Add User", es: "Agregar Usuario", pt: "Adicionar Usuário", ar: "إضافة مستخدم" },
  "Modifier Permissions": { en: "Edit Permissions", es: "Editar Permisos", pt: "Editar Permissões", ar: "تعديل الصلاحيات" },
  "Ajuster Solde": { en: "Adjust Balance", es: "Ajustar Saldo", pt: "Ajustar Saldo", ar: "تعديل الرصيد" },
  "Injecter Code NCK": { en: "Inject NCK Code", es: "Inyectar Código NCK", pt: "Injetar Código NCK", ar: "إدخال كود NCK يدوياً" },
  "Tester la Clé API": { en: "Test API Key", es: "Probar Clave API", pt: "Testar Chave API", ar: "اختبار مفتاح API" },
  "Sauvegarder les Paramètres": { en: "Save Settings", es: "Guardar Ajustes", pt: "Salvar Configurações", ar: "حفظ الإعدادات" },
  "Paramètres sauvegardés avec succès !": { en: "Settings saved successfully!", es: "¡Ajustes guardados con éxito!", pt: "Configurações salvas com sucesso!", ar: "تم حفظ الإعدادات بنجاح!" },

  // ----------------------------------------------------
  // 5. HOME PAGE & HERO
  // ----------------------------------------------------
  "Plateforme GSM Logiciel & Déblocage 2026": { en: "GSM Software & Unlocking Platform 2026", es: "Plataforma GSM de Software y Desbloqueo 2026", pt: "Plataforma GSM de Software e Desbloqueio 2026", ar: "منصة برمجيات وفتح قفل GSM 2026" },
  "Débloquez n'importe quel": { en: "Unlock any", es: "Desbloquee cualquier", pt: "Desbloqueie qualquer", ar: "افتح أي" },
  "téléphone instantanément": { en: "phone instantly", es: "teléfono al instante", pt: "telefone instantaneamente", ar: "هاتف على الفور" },
  "par IMEI.": { en: "by IMEI.", es: "por IMEI.", pt: "por IMEI.", ar: "عبر IMEI." },
  "Serveur NCK & GSM n°1 en Afrique & International": { en: "#1 NCK & GSM Server in Africa & Worldwide", es: "Servidor NCK y GSM n.° 1 en África e Internacional", pt: "Servidor NCK e GSM nº 1 na África e Internacional", ar: "خادم NCK و GSM رقم 1 في إفريقيا والعالم" },
  "Accédez aux serveurs d'usine en direct 24/7. Déblocage officiel d'opérateurs, réinitialisation FRP Samsung/Xiaomi, activations d'outils et diagnostic IMEI.": {
    en: "Access factory servers live 24/7. Official carrier unlocking, Samsung/Xiaomi FRP reset, tool activations and IMEI diagnostics.",
    es: "Acceda a servidores de fábrica en vivo 24/7. Desbloqueo oficial de operador, restablecimiento de FRP Samsung/Xiaomi, activaciones de herramientas y diagnóstico IMEI.",
    pt: "Acesse servidores de fábrica ao vivo 24/7. Desbloqueio oficial de operadora, redefinição de FRP Samsung/Xiaomi, ativações de ferramentas e diagnóstico IMEI.",
    ar: "الوصول المباشر إلى خوادم المصنع 24/7. فتح رسمي لجميع الشبكات، تخطي حسابات FRP سامسونج وشاومي، تفعيل البرامج وفحص IMEI."
  },
  "Paiement Mobile Money & Carte": { en: "Mobile Money & Card Payment", es: "Pago por Mobile Money y Tarjeta", pt: "Pagamento Mobile Money e Cartão", ar: "الدفع عبر الهاتف والبطاقات" },
  "Tester mon IMEI": { en: "Test my IMEI", es: "Probar mi IMEI", pt: "Testar meu IMEI", ar: "فحص IMEI" },
  "Vérifier un IMEI": { en: "Check an IMEI", es: "Verificar un IMEI", pt: "Verificar um IMEI", ar: "فحص IMEI" },
  "Explorer le Catalogue": { en: "Explore Catalog", es: "Explorar Catálogo", pt: "Explorar Catálogo", ar: "تصفح الكتالوج" },
  "Conseiller en Ligne": { en: "Online Advisor", es: "Asesor en Línea", pt: "Consultor Online", ar: "المستشار المباشر" },
  "100% Remboursé si Non Débloqué": { en: "100% Refunded if Not Unlocked", es: "100% Reembolsado si no se desbloquea", pt: "100% Reembolsado se não desbloquear", ar: "استرداد 100% في حال عدم الفتح" },
  "Exécution Automatisée 24/7": { en: "Automated 24/7 Execution", es: "Ejecución Automatizada 24/7", pt: "Execução Automatizada 24/7", ar: "تنفيذ آلي 24/7" },
  "Paiement Sécurisé Mobile Money & Cartes": { en: "Secure Payment Mobile Money & Cards", es: "Pago Seguro Mobile Money y Tarjetas", pt: "Pagamento Seguro Mobile Money e Cartões", ar: "دفع آمن بالهاتف والبطاقات" },
  "Tarifs Réduits Atelier Technicien": { en: "Reduced Workshop Technician Rates", es: "Tarifas Reducidas de Taller Técnico", pt: "Tarifas Reduzidas para Técnicos", ar: "أسعار مخفضة للورش والفنيين" },
  "Vérificateur GSMA Officiel": { en: "Official GSMA Checker", es: "Verificador GSMA Oficial", pt: "Verificador GSMA Oficial", ar: "فاحص GSMA الرسمي" },
  "Catalogue & Tarifs Déblocages": { en: "Catalog & Unlock Rates", es: "Catálogo y Tarifas de Desbloqueo", pt: "Catálogo e Tarifas de Desbloqueio", ar: "كتالوج وأسعار الخدمات" },
  "Assistance & Support Direct 24/7": { en: "Direct 24/7 Support & Help", es: "Asistencia y Soporte Directo 24/7", pt: "Assistência e Suporte Direto 24/7", ar: "الدعم المباشر 24/7" },
  "Taux de Déblocage Réussi": { en: "Successful Unlock Rate", es: "Tasa de Desbloqueo Exitoso", pt: "Taxa de Sucesso no Desbloqueio", ar: "معدل نجاح فتح القفل" },
  "Délai Moyen de Calcul": { en: "Average Processing Time", es: "Tiempo Promedio de Cálculo", pt: "Tempo Médio de Processamento", ar: "متوسط وقت المعالجة" },
  "Services & Licences Actifs": { en: "Active Services & Licenses", es: "Servicios y Licencias Activos", pt: "Serviços e Licenças Ativos", ar: "الخدمات والتراخيص النشطة" },
  "Techniciens & Ateliers": { en: "Technicians & Workshops", es: "Técnicos y Talleres", pt: "Técnicos e Oficinas", ar: "الفنيين والورش" },
  "Services Vedettes & Déblocages les Plus Demandés": { en: "Featured Services & Most Requested Unlocks", es: "Servicios Destacados y Más Solicitados", pt: "Serviços em Destaque e Mais Solicitados", ar: "الخدمات المميزة والأكثر طلباً" },
  "Voir tout le catalogue": { en: "View full catalog", es: "Ver todo el catálogo", pt: "Ver todo o catálogo", ar: "عرض الكتالوج بالكامل" },
  "Tarif Client": { en: "Customer Price", es: "Precio Cliente", pt: "Preço do Cliente", ar: "سعر العميل" },
  "Commander": { en: "Order", es: "Ordenar", pt: "Pedir", ar: "طلب" },
  "Créer un Compte PRO": { en: "Create a PRO Account", es: "Crear Cuenta PRO", pt: "Criar Conta PRO", ar: "إنشاء حساب احترافي" },
  "Espace Ateliers & Dépanneurs GSM": { en: "Workshops & GSM Repairers Space", es: "Espacio para Talleres y Reparadores GSM", pt: "Espaço para Oficinas e Técnicos GSM", ar: "مساحة ورش وصيانة GSM" },
  "Vous êtes réparateur de téléphones ou gérant de boutique GSM ?": { en: "Are you a phone technician or GSM repair shop owner?", es: "¿Es reparador de teléfonos o dueño de tienda GSM?", pt: "Você é técnico de celulares ou dono de loja GSM?", ar: "هل أنت فني صيانة هواتف أو صاحب متجر GSM؟" },
  "Créez un compte Technicien PRO pour débloquer les tarifs de gros (-15% à -30%), accéder aux calculateurs NCK et télécharger les schémas EDL.": {
    en: "Create a PRO Technician account to unlock wholesale discounts (-15% to -30%), access NCK calculators and download EDL schematics.",
    es: "Cree una cuenta de Técnico PRO para desbloquear descuentos mayoristas (-15% a -30%), acceder a calculadoras NCK y descargar esquemas EDL.",
    pt: "Crie uma conta de Técnico PRO para desbloquear descontos de atacado (-15% a -30%), acessar calculadoras NCK e baixar esquemas EDL.",
    ar: "أنشئ حساب فني محترف للحصول على خصومات الجملة (-15% إلى -30%) والوصول إلى حاسبات NCK وتحميل مخططات EDL."
  },

  // ----------------------------------------------------
  // 6. SERVICES CATALOG & CATEGORIES
  // ----------------------------------------------------
  "Tous les Services": { en: "All Services", es: "Todos los Servicios", pt: "Todos os Serviços", ar: "جميع الخدمات" },
  "Toutes les Catégories": { en: "All Categories", es: "Todas las Categorías", pt: "Todas as Categorias", ar: "جميع الفئات" },
  "Déblocage Réseau / SIM": { en: "Network / SIM Unlock", es: "Desbloqueo de Red / SIM", pt: "Desbloqueio de Rede / SIM", ar: "فتح شبكة الهاتف / SIM" },
  "Bypass iCloud / Apple": { en: "iCloud / Apple Bypass", es: "Bypass iCloud / Apple", pt: "Bypass iCloud / Apple", ar: "تخطي آيكلاود / آبل" },
  "Bypass FRP Google": { en: "Google FRP Bypass", es: "Bypass FRP Google", pt: "Bypass FRP Google", ar: "تخطي حساب جوجل FRP" },
  "Licences & Activations": { en: "Licenses & Activations", es: "Licencias y Activaciones", pt: "Licenças e Ativações", ar: "التراخيص والتفعيلات" },
  "Vérification IMEI / GSMA": { en: "IMEI / GSMA Check", es: "Verificación IMEI / GSMA", pt: "Verificação IMEI / GSMA", ar: "فحص IMEI / GSMA" },
  "Prix Public": { en: "Public Price", es: "Precio Público", pt: "Preço Público", ar: "السعر للعامة" },
  "Prix Technicien PRO": { en: "PRO Technician Price", es: "Precio Técnico PRO", pt: "Preço Técnico PRO", ar: "سعر الفني المحترف" },
  "Économie de": { en: "Saving of", es: "Ahorro de", pt: "Economia de", ar: "توفير قدره" },
  "Disponible": { en: "Available", es: "Disponible", pt: "Disponível", ar: "متاح" },
  "Maintenance": { en: "Maintenance", es: "Mantenimiento", pt: "Manutenção", ar: "صيانة" },
  "Délai estimé": { en: "Estimated time", es: "Tiempo estimado", pt: "Prazo estimado", ar: "الوقت المقدر" },
  "Délai moyen": { en: "Average time", es: "Tiempo promedio", pt: "Prazo médio", ar: "متوسط الوقت" },
  "Taux de succès": { en: "Success rate", es: "Tasa de éxito", pt: "Taxa de sucesso", ar: "نسبة النجاح" },
  "À partir de": { en: "Starting from", es: "A partir de", pt: "A partir de", ar: "ابتداءً من" },
  "Aucun service ne correspond à votre recherche.": { en: "No service matches your search.", es: "Ningún servicio coincide con su búsqueda.", pt: "Nenhum serviço corresponde à sua pesquisa.", ar: "لا توجد خدمات مطابقة لبحثك." },

  // ----------------------------------------------------
  // 7. IMEI CHECKER & DIAGNOSTICS
  // ----------------------------------------------------
  "Vérificateur IMEI Direct & Diagnostic Constructeur": { en: "Direct IMEI Checker & Manufacturer Diagnostics", es: "Verificador Directo IMEI y Diagnóstico del Fabricante", pt: "Verificador Direto IMEI e Diagnóstico do Fabricante", ar: "فاحص IMEI المباشر وتشخيص الشركة المصنعة" },
  "Vérificateur IMEI & Diagnostic GSMA": { en: "IMEI Checker & GSMA Diagnostics", es: "Verificador IMEI y Diagnóstico GSMA", pt: "Verificador IMEI e Diagnóstico GSMA", ar: "فاحص IMEI وتشخيص GSMA" },
  "Interrogez instantanément les bases de données mondiales GSMA et serveurs constructeurs (Apple, Samsung, Xiaomi, Huawei, etc.).": {
    en: "Instantly query global GSMA databases and manufacturer servers (Apple, Samsung, Xiaomi, Huawei, etc.).",
    es: "Consulte al instante las bases de datos mundiales de GSMA y servidores de fabricantes (Apple, Samsung, Xiaomi, Huawei, etc.).",
    pt: "Consulte instantaneamente os bancos de dados mundiais da GSMA e servidores dos fabricantes (Apple, Samsung, Xiaomi, Huawei, etc.).",
    ar: "استعلم فوراً من قواعد بيانات GSMA العالمية وخوادم الشركات المصنعة (آبل، سامسونج، شاومي، هواوي، إلخ)."
  },
  "Statut Blacklist / Vol": { en: "Blacklist / Theft Status", es: "Estado de Lista Negra / Robo", pt: "Status de Lista Negra / Roubo", ar: "حالة القائمة السوداء / السرقة" },
  "Statut Blacklist / GSMA": { en: "Blacklist / GSMA Status", es: "Estado de Lista Negra / GSMA", pt: "Status de Lista Negra / GSMA", ar: "حالة القائمة السوداء / GSMA" },
  "Verrouillage Opérateur": { en: "Carrier / SIM Lock", es: "Bloqueo de Operador", pt: "Bloqueio de Operadora", ar: "قفل المشغل / الشبكة" },
  "Verrouillage Réseau (SIM Lock)": { en: "Network Lock (SIM Lock)", es: "Bloqueo de Red (SIM Lock)", pt: "Bloqueio de Rede (SIM Lock)", ar: "قفل الشبكة (SIM Lock)" },
  "Statut iCloud / FRP": { en: "iCloud / FRP Status", es: "Estado iCloud / FRP", pt: "Status iCloud / FRP", ar: "حالة iCloud / FRP" },
  "Statut iCloud / Find My": { en: "iCloud / Find My Status", es: "Estado iCloud / Buscar", pt: "Status iCloud / Buscar", ar: "حالة iCloud / Find My" },
  "Vérifier cet IMEI": { en: "Check this IMEI", es: "Verificar este IMEI", pt: "Verificar este IMEI", ar: "فحص هذا الـ IMEI" },
  "Lancer le Diagnostic": { en: "Run Diagnostics", es: "Ejecutar Diagnóstico", pt: "Executar Diagnóstico", ar: "بدء التشخيص" },
  "Interrogation des serveurs mondiaux...": { en: "Querying global servers...", es: "Consultando servidores mundiales...", pt: "Consultando servidores globais...", ar: "جارٍ الاتصال بالخوادم العالمية..." },
  "Propre (Clean)": { en: "Clean", es: "Limpio (Clean)", pt: "Limpo (Clean)", ar: "نظيف (Clean)" },
  "Verrouillé": { en: "Locked", es: "Bloqueado", pt: "Bloqueado", ar: "مقفل" },
  "Verrouillé (Locked)": { en: "Locked", es: "Bloqueado (Locked)", pt: "Bloqueado (Locked)", ar: "مقفل (Locked)" },
  "Déverrouillé": { en: "Unlocked", es: "Desbloqueado", pt: "Desbloqueado", ar: "مفتوح" },
  "Déverrouillé (Unlocked)": { en: "Unlocked", es: "Desbloqueado (Unlocked)", pt: "Desbloqueado (Unlocked)", ar: "مفتوح (Unlocked)" },
  "Marque Détectée": { en: "Detected Brand", es: "Marca Detectada", pt: "Marca Detectada", ar: "العلامة التجارية" },
  "Marque / Fabricant": { en: "Brand / Manufacturer", es: "Marca / Fabricante", pt: "Marca / Fabricante", ar: "العلامة / الشركة المصنعة" },
  "Modèle Détecté": { en: "Detected Model", es: "Modelo Detectado", pt: "Modelo Detectado", ar: "الموديل المكتشف" },
  "Modèle de Téléphone": { en: "Phone Model", es: "Modelo de Teléfono", pt: "Modelo do Telefone", ar: "موديل الهاتف" },
  "Numéro de Série (SN)": { en: "Serial Number (SN)", es: "Número de Serie (SN)", pt: "Número de Série (SN)", ar: "الرقم التسلسلي (SN)" },
  "Garantie Constructeur": { en: "Manufacturer Warranty", es: "Garantía del Fabricante", pt: "Garantia do Fabricante", ar: "ضمان الشركة المصنعة" },
  "Statut Garantie Constructeur": { en: "Manufacturer Warranty Status", es: "Estado de Garantía del Fabricante", pt: "Status de Garantia do Fabricante", ar: "حالة ضمان الشركة المصنعة" },
  "Protection Google FRP": { en: "Google FRP Protection", es: "Protección Google FRP", pt: "Proteção Google FRP", ar: "حماية جوجل FRP" },
  "Statut iCloud Activation Lock": { en: "iCloud Activation Lock Status", es: "Estado de Bloqueo iCloud", pt: "Status do Bloqueio iCloud", ar: "حالة قفل تنشيط آيكلاود" },
  "Réseau d'Origine": { en: "Original Carrier", es: "Operador de Origen", pt: "Operadora de Origem", ar: "الشبكة الأصلية" },
  "Résultat du Diagnostic": { en: "Diagnostic Result", es: "Resultado del Diagnóstico", pt: "Resultado do Diagnóstico", ar: "نتيجة التشخيص" },
  "Rapport de Diagnostic Officiel": { en: "Official Diagnostic Report", es: "Informe de Diagnóstico Oficial", pt: "Relatório de Diagnóstico Oficial", ar: "تقرير التشخيص الرسمي" },
  "Éligible au déblocage immédiat": { en: "Eligible for immediate unlock", es: "Elegible para desbloqueo inmediato", pt: "Elegível para desbloqueio imediato", ar: "مؤهل لفتح القفل الفوري" },
  "Débloquer cet appareil": { en: "Unlock this device", es: "Desbloquear este dispositivo", pt: "Desbloquear este aparelho", ar: "فتح قفل هذا الجهاز" },

  // ----------------------------------------------------
  // 8. SCHEMATICS & EDL TESTPOINTS
  // ----------------------------------------------------
  "Schémathèque d'Atelier & Points de Test EDL 9008": { en: "Workshop Schematics & EDL 9008 TestPoints", es: "Esquemas de Taller y Puntos de Prueba EDL 9008", pt: "Esquemas de Oficina e Pontos de Teste EDL 9008", ar: "مخططات الورشة ونقاط فحص EDL 9008" },
  "Schémathèque & Points de Test EDL": { en: "Schematics & EDL TestPoints", es: "Esquemas y Puntos de Prueba EDL", pt: "Esquemas e Pontos de Teste EDL", ar: "مخططات ونقاط فحص EDL" },
  "Diagrammes électroniques officiels, schémas de cartes mères et localisations de points de test pour les techniciens GSM.": {
    en: "Official electronic diagrams, motherboard schematics, and testpoint locations for GSM technicians.",
    es: "Diagramas electrónicos oficiales, esquemas de placas base y ubicaciones de puntos de prueba para técnicos GSM.",
    pt: "Diagramas eletrônicos oficiais, esquemas de placas-mãe e localizações de pontos de teste para técnicos GSM.",
    ar: "المخططات الإلكترونية الرسمية ومخططات اللوحات الأم وتحديد نقاط الفحص لفنيي GSM."
  },
  "Schémas de cartes mères, boardviews et points de test EDL 9008": { en: "Motherboard schematics, boardviews and EDL 9008 testpoints", es: "Esquemas de placas base, boardviews y puntos de prueba EDL 9008", pt: "Esquemas de placas-mãe, boardviews e pontos de teste EDL 9008", ar: "مخططات اللوحات الأم ونقاط فحص EDL 9008" },
  "Télécharger le Schéma PDF": { en: "Download PDF Schematic", es: "Descargar Esquema en PDF", pt: "Baixar Esquema em PDF", ar: "تحميل المخطط PDF" },
  "Localisation TestPoint EDL": { en: "EDL TestPoint Pinout", es: "Ubicación TestPoint EDL", pt: "Localização TestPoint EDL", ar: "تحديد موقع TestPoint EDL" },
  "Voir les TestPoints": { en: "View TestPoints", es: "Ver Puntos de Prueba", pt: "Ver Pontos de Teste", ar: "عرض نقاط الفحص" },
  "Mode Forcé Qualcomm EDL 9008": { en: "Forced Qualcomm EDL 9008 Mode", es: "Modo Forzado Qualcomm EDL 9008", pt: "Modo Forçado Qualcomm EDL 9008", ar: "وضع إجباري كوالكوم EDL 9008" },
  "Firmware d'Usine Vérifié": { en: "Verified Factory Firmware", es: "Firmware de Fábrica Verificado", pt: "Firmware de Fábrica Verificado", ar: "سوفت وير المصنع الموثوق" },
  "Tous les Constructeurs": { en: "All Manufacturers", es: "Todos los Fabricantes", pt: "Todos os Fabricantes", ar: "جميع الشركات المصنعة" },
  "Drivers & Pilotes Recommandés": { en: "Recommended Drivers", es: "Controladores Recomendados", pt: "Drivers Recomendados", ar: "التعريفات الموصى بها" },
  "Schémas Disponibles": { en: "Available Schematics", es: "Esquemas Disponibles", pt: "Esquemas Disponíveis", ar: "المخططات المتاحة" },

  // ----------------------------------------------------
  // 9. ORDERS & TABLES
  // ----------------------------------------------------
  "Historique de vos Commandes": { en: "Your Order History", es: "Historial de sus Pedidos", pt: "Histórico dos seus Pedidos", ar: "سجل طلباتك" },
  "N° Commande": { en: "Order #", es: "N.º de Pedido", pt: "Nº do Pedido", ar: "رقم الطلب" },
  "Service GSM": { en: "GSM Service", es: "Servicio GSM", pt: "Serviço GSM", ar: "خدمة GSM" },
  "Identifiant IMEI / SN": { en: "IMEI / SN Identifier", es: "Identificador IMEI / SN", pt: "Identificador IMEI / SN", ar: "معرف IMEI / SN" },
  "IMEI / Série": { en: "IMEI / Serial", es: "IMEI / Serie", pt: "IMEI / Série", ar: "IMEI / الرقم التسلسلي" },
  "Montant Payé": { en: "Amount Paid", es: "Monto Pagado", pt: "Valor Pago", ar: "المبلغ المدفوع" },
  "Statut": { en: "Status", es: "Estado", pt: "Status", ar: "الحالة" },
  "Date": { en: "Date", es: "Fecha", pt: "Data", ar: "التاريخ" },
  "Code Obtenu / Résultat": { en: "Obtained Code / Result", es: "Código Obtenido / Resultado", pt: "Código Obtido / Resultado", ar: "الكود المحصل عليه / النتيجة" },
  "En attente": { en: "Pending", es: "Pendiente", pt: "Pendente", ar: "قيد الانتظار" },
  "En cours": { en: "In progress", es: "En proceso", pt: "Em processamento", ar: "قيد التنفيذ" },
  "Terminé": { en: "Completed", es: "Completado", pt: "Concluído", ar: "مكتمل" },
  "Rejeté": { en: "Rejected", es: "Rechazado", pt: "Rejeitado", ar: "مرفوض" },
  "Remboursé": { en: "Refunded", es: "Reembolsado", pt: "Reembolsado", ar: "مسترد" },
  "Copier le code": { en: "Copy Code", es: "Copiar Código", pt: "Copiar Código", ar: "نسخ الكود" },
  "Aucune commande enregistrée pour le moment.": { en: "No orders placed yet.", es: "No hay pedidos registrados por el momento.", pt: "Nenhum pedido registrado no momento.", ar: "لا توجد طلبات مسجلة حتى الآن." },

  // ----------------------------------------------------
  // 10. WALLET & RECHARGE
  // ----------------------------------------------------
  "Portefeuille & Recharge Sécurisée": { en: "Wallet & Secure Top-Up", es: "Billetera y Recarga Segura", pt: "Carteira e Recarga Segura", ar: "المحفظة والشحن الآمن" },
  "Mon Portefeuille & Recharges": { en: "My Wallet & Top-ups", es: "Mi Billetera y Recargas", pt: "Minha Carteira e Recargas", ar: "محفظتي وعمليات الشحن" },
  "Solde Actuel Disponible": { en: "Current Available Balance", es: "Saldo Actual Disponible", pt: "Saldo Atual Disponível", ar: "الرصيد المتاح حالياً" },
  "Montant à recharger (XOF)": { en: "Amount to top up (XOF)", es: "Monto a recargar (XOF)", pt: "Valor a recarregar (XOF)", ar: "مبلغ الشحن (XOF)" },
  "Montant à Recharger (XOF)": { en: "Amount to Top Up (XOF)", es: "Monto a Recargar (XOF)", pt: "Valor a Recarregar (XOF)", ar: "مبلغ الشحن (XOF)" },
  "Choisir le moyen de paiement": { en: "Choose payment method", es: "Elegir método de pago", pt: "Escolher método de pagamento", ar: "اختر طريقة الدفع" },
  "Payer par Mobile Money (MTN, Moov, Orange, Wave)": { en: "Pay by Mobile Money (MTN, Moov, Orange, Wave)", es: "Pagar con Mobile Money (MTN, Moov, Orange, Wave)", pt: "Pagar com Mobile Money (MTN, Moov, Orange, Wave)", ar: "الدفع بالهاتف (MTN, Moov, Orange, Wave)" },
  "Payer par Carte Bancaire (Visa, Mastercard)": { en: "Pay by Credit/Debit Card (Visa, Mastercard)", es: "Pagar con Tarjeta (Visa, Mastercard)", pt: "Pagar com Cartão (Visa, Mastercard)", ar: "الدفع ببطاقة بنكية (Visa, Mastercard)" },
  "Payer en Crypto USDT Web3 (+3% Bonus)": { en: "Pay with Crypto USDT Web3 (+3% Bonus)", es: "Pagar en Cripto USDT Web3 (+3% Bono)", pt: "Pagar em Cripto USDT Web3 (+3% Bônus)", ar: "الدفع بالعملات الرقمية USDT (+3% مكافأة)" },
  "Paiement 100% Sécurisé via Feexpay": { en: "100% Secure Payment via Feexpay", es: "Pago 100% Seguro vía Feexpay", pt: "Pagamento 100% Seguro via Feexpay", ar: "دفع آمن 100% عبر Feexpay" },
  "Paiement 100% Sécurisé (Mobile Money, Cartes & Crypto)": { en: "100% Secure Payment (Mobile Money, Cards & Crypto)", es: "Pago 100% Seguro (Mobile Money, Tarjetas y Cripto)", pt: "Pagamento 100% Seguro (Mobile Money, Cartões e Cripto)", ar: "دفع آمن 100% (Mobile Money، بطاقات وعملات رقمية)" },
  "Paiement instantané par Mobile Money (MTN, Moov, Orange, Wave) ou Carte Bancaire.": {
    en: "Instant payment via Mobile Money (MTN, Moov, Orange, Wave) or Bank Card.",
    es: "Pago instantáneo por Mobile Money (MTN, Moov, Orange, Wave) o Tarjeta Bancaria.",
    pt: "Pagamento instantâneo via Mobile Money (MTN, Moov, Orange, Wave) ou Cartão de Crédito.",
    ar: "دفع فوري عبر الهاتف (MTN, Moov, Orange, Wave) أو البطاقات المصرفية."
  },
  "Paiement instantané par Mobile Money, Cartes & Crypto USDT (+3% Bonus)": {
    en: "Instant payment via Mobile Money, Cards & Crypto USDT (+3% Bonus)",
    es: "Pago instantáneo por Mobile Money, Tarjetas y Cripto USDT (+3% Bono)",
    pt: "Pagamento instantâneo via Mobile Money, Cartões e Cripto USDT (+3% Bônus)",
    ar: "دفع فوري عبر الهاتف، البطاقات والعملات الرقمية USDT (+3% مكافأة)"
  },
  "Historique des transactions": { en: "Transaction History", es: "Historial de Transacciones", pt: "Histórico de Transações", ar: "سجل المعاملات" },
  "Paiement initié avec succès !": { en: "Payment initiated successfully!", es: "¡Pago iniciado con éxito!", pt: "Pagamento iniciado com sucesso!", ar: "تم بدء عملية الدفع بنجاح!" },

  // ----------------------------------------------------
  // 11. MODALS & FORMS
  // ----------------------------------------------------
  "Commander ce Service GSM": { en: "Order this GSM Service", es: "Solicitar este Servicio GSM", pt: "Pedir este Serviço GSM", ar: "طلب هذه الخدمة" },
  "Numéro IMEI ou Numéro de Série (15 chiffres)": { en: "IMEI or Serial Number (15 digits)", es: "Número IMEI o Número de Serie (15 dígitos)", pt: "Número IMEI ou Número de Série (15 dígitos)", ar: "رقم IMEI أو الرقم التسلسلي (15 رقماً)" },
  "Mode de Paiement": { en: "Payment Method", es: "Método de Pago", pt: "Método de Pagamento", ar: "طريقة الدفع" },
  "Payer avec mon Solde Portefeuille": { en: "Pay with Wallet Balance", es: "Pagar con Saldo de Billetera", pt: "Pagar com Saldo da Carteira", ar: "الدفع من رصيد المحفظة" },
  "Payer directement via Feexpay (Mobile Money / Carte)": { en: "Pay directly via Feexpay (Mobile Money / Card)", es: "Pagar directamente vía Feexpay (Mobile Money / Tarjeta)", pt: "Pagar diretamente via Feexpay (Mobile Money / Cartão)", ar: "الدفع مباشرة عبر Feexpay" },
  "Payer en Crypto USDT (Trust Wallet, +3% Bonus)": { en: "Pay in Crypto USDT (Trust Wallet, +3% Bonus)", es: "Pagar en Cripto USDT (Trust Wallet, +3% Bono)", pt: "Pagar em Cripto USDT (Trust Wallet, +3% Bônus)", ar: "الدفع بـ Crypto USDT (Trust Wallet، مكافأة +3%)" },
  "Total à payer": { en: "Total to pay", es: "Total a pagar", pt: "Total a pagar", ar: "المبلغ الإجمالي" },
  "Confirmer la commande": { en: "Confirm Order", es: "Confirmar Pedido", pt: "Confirmar Pedido", ar: "تأكيد الطلب" },
  "Solde insuffisant": { en: "Insufficient balance", es: "Saldo insuficiente", pt: "Saldo insuficiente", ar: "رصيد غير كافٍ" },
  "Validation & Lancement Serveur...": { en: "Validating & Launching Server...", es: "Validando y Lanzando Servidor...", pt: "Validando e Iniciando Servidor...", ar: "جارٍ التحقق وبدء الخادم..." },

  // Auth & Profile
  "Bienvenue sur NextGenUnlockGSM": { en: "Welcome to NextGenUnlockGSM", es: "Bienvenido a NextGenUnlockGSM", pt: "Bem-vindo ao NextGenUnlockGSM", ar: "مرحباً بكم في NextGenUnlockGSM" },
  "Connexion à votre Espace": { en: "Sign In to your Account", es: "Iniciar sesión en su cuenta", pt: "Entrar na sua conta", ar: "تسجيل الدخول إلى حسابك" },
  "Création de Compte GSM": { en: "Create GSM Account", es: "Crear Cuenta GSM", pt: "Criar Conta GSM", ar: "إنشاء حساب GSM" },
  "Connectez-vous pour gérer vos commandes et accéder aux tarifs dépanneurs.": {
    en: "Sign in to manage your orders and access technician rates.",
    es: "Inicie sesión para administrar sus pedidos y acceder a tarifas de técnicos.",
    pt: "Entre para gerenciar seus pedidos e acessar preços de técnicos.",
    ar: "سجل الدخول لإدارة طلباتك والوصول إلى أسعار الفنيين."
  },
  "Adresse Email": { en: "Email Address", es: "Correo Electrónico", pt: "Endereço de Email", ar: "البريد الإلكتروني" },
  "Mot de passe": { en: "Password", es: "Contraseña", pt: "Senha", ar: "كلمة المرور" },
  "Nom complet / Nom de l'Atelier": { en: "Full Name / Workshop Name", es: "Nombre Completo / Nombre del Taller", pt: "Nome Completo / Nome da Oficina", ar: "الاسم الكامل / اسم الورشة" },
  "Nom complet / Atelier": { en: "Full Name / Workshop", es: "Nombre Completo / Taller", pt: "Nome Completo / Oficina", ar: "الاسم الكامل / الورشة" },
  "Numéro de téléphone (WhatsApp)": { en: "Phone Number (WhatsApp)", es: "Número de Teléfono (WhatsApp)", pt: "Número de Telefone (WhatsApp)", ar: "رقم الهاتف (واتساب)" },
  "Numéro de téléphone WhatsApp": { en: "WhatsApp Phone Number", es: "Número de WhatsApp", pt: "Número de WhatsApp", ar: "رقم هاتف واتساب" },
  "Type de compte": { en: "Account Type", es: "Tipo de Cuenta", pt: "Tipo de Conta", ar: "نوع الحساب" },
  "Client Particulier": { en: "Standard Client", es: "Cliente Particular", pt: "Cliente Padrão", ar: "عميل فردي" },
  "Compte Client Particulier": { en: "Standard Client Account", es: "Cuenta de Cliente Particular", pt: "Conta de Cliente Padrão", ar: "حساب عميل عادي" },
  "Technicien Réparateur GSM (Accès tarifs préférentiels)": { en: "GSM Technician (Preferential rates access)", es: "Técnico Reparador GSM (Acceso a tarifas preferenciales)", pt: "Técnico Reparador GSM (Acesso a tarifas especiais)", ar: "فني صيانة GSM (أسعار خاصة)" },
  "Compte Technicien Réparateur (Remises PRO)": { en: "Technician Account (PRO Discounts)", es: "Cuenta de Técnico (Descuentos PRO)", pt: "Conta de Técnico (Descontos PRO)", ar: "حساب فني صيانة (خصومات PRO)" },
  "Créer mon compte": { en: "Create my account", es: "Crear mi cuenta", pt: "Criar minha conta", ar: "إنشاء حسابي" },
  "Créer mon Compte": { en: "Create my Account", es: "Crear mi Cuenta", pt: "Criar minha Conta", ar: "إنشاء حسابي" },
  "Se Connecter": { en: "Sign In", es: "Iniciar Sesión", pt: "Entrar", ar: "تسجيل الدخول" },
  "Pas encore de compte ? S'inscrire": { en: "Don't have an account? Sign up", es: "¿No tiene una cuenta? Registrarse", pt: "Não tem uma conta? Cadastre-se", ar: "ليس لديك حساب؟ سجل الآن" },
  "Déjà un compte ? Se connecter": { en: "Already have an account? Sign in", es: "¿Ya tiene una cuenta? Iniciar sesión", pt: "Já tem uma conta? Entrar", ar: "هل لديك حساب بالفعل؟ تسجيل الدخول" },
  "Connexion réussie ! Bienvenue.": { en: "Sign in successful! Welcome.", es: "¡Inicio de sesión exitoso! Bienvenido.", pt: "Login bem-sucedido! Bem-vindo.", ar: "تم تسجيل الدخول بنجاح! مرحباً بك." },

  // ----------------------------------------------------
  // 12. CHATBOT & AI ADVISOR
  // ----------------------------------------------------
  "Conseiller GSM IA & Support": { en: "AI GSM Advisor & Support", es: "Asesor IA GSM y Soporte", pt: "Consultor GSM IA e Suporte", ar: "مستشار GSM الذكي والدعم" },
  "En ligne 24/7": { en: "Online 24/7", es: "En línea 24/7", pt: "Online 24/7", ar: "متصل 24/7" },
  "Parler à un conseiller humain": { en: "Talk to human engineer", es: "Hablar con ingeniero humano", pt: "Falar com engenheiro humano", ar: "التحدث إلى مهندس بشري" },
  "Comment fonctionne le site ?": { en: "How does the site work?", es: "¿Cómo funciona el sitio?", pt: "Como funciona o site?", ar: "كيف يعمل الموقع؟" },
  "Quelles sont les licences disponibles ?": { en: "What licenses are available?", es: "¿Qué licencias están disponibles?", pt: "Quais licenças estão disponíveis?", ar: "ما هي التراخيص المتاحة؟" },
  "Quels sont vos tarifs de déblocage ?": { en: "What are your unlocking prices?", es: "¿Cuáles son sus precios de desbloqueo?", pt: "Quais são seus preços de desbloqueio?", ar: "ما هي أسعار فك القفل؟" },
  "Comment recharger par Mobile Money ?": { en: "How to recharge via Mobile Money?", es: "¿Cómo recargar por Mobile Money?", pt: "Como recarregar com Mobile Money?", ar: "كيفية الشحن عبر الهاتف المحمول؟" },
  "Se connecter à mon compte": { en: "Sign in to my account", es: "Iniciar sesión en mi cuenta", pt: "Entrar na minha conta", ar: "تسجيل الدخول إلى حسابي" },
  "Comment recharger mon portefeuille ?": { en: "How to top up my wallet?", es: "¿Cómo recargar mi billetera?", pt: "Como recarregar minha carteira?", ar: "كيف أشحن محفظتي؟" },

  // ----------------------------------------------------
  // 13. COMMON UI ACTIONS & ATOMS
  // ----------------------------------------------------
  "Fermer": { en: "Close", es: "Cerrar", pt: "Fechar", ar: "إغلاق" },
  "Annuler": { en: "Cancel", es: "Cancelar", pt: "Cancelar", ar: "إلغاء" },
  "Valider": { en: "Validate", es: "Validar", pt: "Validar", ar: "تأكيد" },
  "Enregistrer": { en: "Save", es: "Guardar", pt: "Salvar", ar: "حفظ" },
  "Sauvegarder": { en: "Save", es: "Guardar", pt: "Salvar", ar: "حفظ" },
  "Copier": { en: "Copy", es: "Copiar", pt: "Copiar", ar: "نسخ" },
  "Copié !": { en: "Copied!", es: "¡Copiado!", pt: "Copiado!", ar: "تم النسخ!" },
  "Détails": { en: "Details", es: "Detalles", pt: "Detalhes", ar: "التفاصيل" },
  "Retour": { en: "Back", es: "Volver", pt: "Voltar", ar: "رجوع" },
  "Chargement...": { en: "Loading...", es: "Cargando...", pt: "Carregando...", ar: "جار التحميل..." },
  "Chargement en cours...": { en: "Loading in progress...", es: "Cargando en curso...", pt: "Carregando...", ar: "جارٍ التحميل..." },
  "Opération réussie": { en: "Operation successful", es: "Operación exitosa", pt: "Operação bem-sucedida", ar: "تمت العملية بنجاح" },
  "Une erreur est survenue": { en: "An error occurred", es: "Ocurrió un error", pt: "Ocorreu um erro", ar: "حدث خطأ ما" },
  "Envoyer": { en: "Send", es: "Enviar", pt: "Enviar", ar: "إرسال" },
  "Modifier": { en: "Edit", es: "Editar", pt: "Editar", ar: "تعديل" },
  "Supprimer": { en: "Delete", es: "Eliminar", pt: "Excluir", ar: "حذف" },
  "Confirmer": { en: "Confirm", es: "Confirmar", pt: "Confirmar", ar: "تأكيد" },
  "Rechercher...": { en: "Search...", es: "Buscar...", pt: "Pesquisar...", ar: "بحث..." },
  "Télécharger": { en: "Download", es: "Descargar", pt: "Baixar", ar: "تحميل" },
  "Gratuit": { en: "Free", es: "Gratis", pt: "Grátis", ar: "مجاني" },
  "Instantané": { en: "Instant", es: "Instantáneo", pt: "Instantâneo", ar: "فوري" },
  "Vérifié": { en: "Verified", es: "Verificado", pt: "Verificado", ar: "موثق" },
  "Actif": { en: "Active", es: "Activo", pt: "Ativo", ar: "نشط" },
  "Inactif": { en: "Inactive", es: "Inactivo", pt: "Inativo", ar: "غير نشط" },
  "Désactiver": { en: "Deactivate", es: "Desactivar", pt: "Desativar", ar: "تعطيل" },
  "Activé": { en: "Active", es: "Activo", pt: "Ativo", ar: "مفعل" },
  "Désactivé": { en: "Disabled", es: "Desactivado", pt: "Desativado", ar: "معطل" },
  "Total": { en: "Total", es: "Total", pt: "Total", ar: "الإجمالي" },
  "Utilisateurs": { en: "Users", es: "Usuarios", pt: "Usuários", ar: "المستخدمين" },
  "Paramètres": { en: "Settings", es: "Ajustes", pt: "Configurações", ar: "الإعدادات" },
  "Actions": { en: "Actions", es: "Acciones", pt: "Ações", ar: "إجراءات" },

  // Promo Codes & Model Coverage
  "Tous Modèles Couverts (Anciens & Récents)": { en: "All Models Covered (Legacy & New)", es: "Todos los Modelos Cubiertos (Antiguos y Nuevos)", pt: "Todos os Modelos Cobertos (Antigos e Novos)", ar: "جميع الموديلات مدعومة (القديمة والحديثة)" },
  "NOUVELLE OFFRE FLASH": { en: "NEW FLASH OFFER", es: "NUEVA OFERTA FLASH", pt: "NOVA OFERTA FLASH", ar: "عرض سريع جديد" },
  "Copier le Code": { en: "Copy Code", es: "Copiar Código", pt: "Copiar Código", ar: "نسخ الكود" },
  "Codes Promo & Offres Spéciales Actives": { en: "Active Promo Codes & Special Offers", es: "Códigos Promo y Ofertas Especiales Activas", pt: "Códigos Promo e Ofertas Especiais Ativas", ar: "الأكواد الترويجية والعروض الخاصة النشطة" },
  "Offres Pro & Coupons Atelier Actifs": { en: "Active Pro Offers & Workshop Vouchers", es: "Ofertas Pro y Cupones de Taller Activos", pt: "Ofertas Pro e Cupons de Oficina Ativos", ar: "العروض الاحترافية وقسائم الورشة النشطة" },
  "Offres actives :": { en: "Active offers:", es: "Ofertas activas:", pt: "Ofertas ativas:", ar: "العروض النشطة:" },
  "Vous êtes réparateur GSM ou vous gérez un atelier de téléphonie ?": { en: "Are you a GSM technician or managing a phone repair workshop?", es: "¿Es técnico GSM o gestiona un taller de reparación de teléfonos?", pt: "Você é um técnico GSM ou gerencia uma oficina de reparo?", ar: "هل أنت فني صيانة GSM أو تدير ورشة إصلاح هواتف؟" },
  "Bénéficiez de tarifs grossistes réduits, de déblocages automatiques ultra-rapides et d'un accompagnement personnalisé 24h/24.": { en: "Enjoy discounted wholesale rates, ultra-fast automated unlocks, and 24/7 dedicated personal assistance.", es: "Obtenga precios al por mayor reducidos, desbloqueos automáticos ultrarrápidos y atención personalizada 24/7.", pt: "Obtenha preços de atacado reduzidos, desbloqueios automáticos ultrarrápidos e atendimento personalizado 24/7.", ar: "احصل على أسعار جملة مخفضة، وفتح قفل تلقائي أسرع ما يمكن، ومتابعة شخصية على مدار الساعة." },
  "Ouvrir un Compte Pro / Atelier": { en: "Open a Pro / Workshop Account", es: "Abrir una Cuenta Pro / Taller", pt: "Abrir uma Conta Pro / Oficina", ar: "فتح حساب محترف / ورشة" },

  // Chat keys
  "chat.placeholder": { en: "Ask your question here (e.g. price, unlock, top-up...)", es: "Haga su pregunta aquí (ej: precio, desbloqueo, recarga...)", pt: "Faça sua pergunta aqui (ex: preço, desbloqueio, recarga...)", ar: "اطرح سؤالك هنا (مثال: السعر، فتح القفل، الشحن...)" },
  "chat.title": { en: "24/7 Online Technical Advisor", es: "Asesor Técnico en Línea 24/7", pt: "Consultor Técnico Online 24/7", ar: "مستشار تقني مباشر 24/7" },
  "Posez votre question ici (ex: prix, déblocage, recharge...)": { en: "Ask your question here (e.g. price, unlock, top-up...)", es: "Haga su pregunta aquí (ej: precio, desbloqueo, recarga...)", pt: "Faça sua pergunta aqui (ex: preço, desbloqueio, recarga...)", ar: "اطرح سؤالك هنا (مثال: السعر، فتح القفل، الشحن...)" },
};
