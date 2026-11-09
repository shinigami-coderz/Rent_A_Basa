'use client';

import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export interface PartiesCardProps {
  isLocked: boolean;
  landlordName: string;
  landlordPhone: string;
  landlordEmail: string;
  tenantName: string;
  tenantPhone: string;
  tenantEmail: string;
  onChangeField: (field: string, value: string) => void;
}

export function PartiesCard({
  isLocked,
  landlordName,
  landlordPhone,
  landlordEmail,
  tenantName,
  tenantPhone,
  tenantEmail,
  onChangeField,
}: PartiesCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.05 }}
    >
      <Card className="p-6 sm:p-10">
        <div className="flex items-center gap-4 mb-7">
          <div className="w-10 h-10 rounded-full bg-[#dcebe4] text-[#0b5a49] font-semibold flex items-center justify-center shrink-0">
            1
          </div>
          <div>
            <h2 className="font-serif text-[24px] font-semibold leading-[1.2]">Parties</h2>
            <div className="text-[14px] text-[#52625c]">Who is signing this agreement</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="l1" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
              Landlord name
            </label>
            <Input
              id="l1"
              disabled={isLocked}
              value={landlordName}
              onChange={(e) => onChangeField('landlordName', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="l2" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
              Landlord phone
            </label>
            <Input
              id="l2"
              disabled={isLocked}
              value={landlordPhone}
              onChange={(e) => onChangeField('landlordPhone', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="t1" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
              Tenant name
            </label>
            <Input
              id="t1"
              disabled={isLocked}
              value={tenantName}
              onChange={(e) => onChangeField('tenantName', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="t2" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
              Tenant phone
            </label>
            <Input
              id="t2"
              disabled={isLocked}
              value={tenantPhone}
              onChange={(e) => onChangeField('tenantPhone', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="l3" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
              Landlord email
            </label>
            <Input
              id="l3"
              type="email"
              disabled={isLocked}
              value={landlordEmail}
              onChange={(e) => onChangeField('landlordEmail', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="t3" className="block text-[13px] font-semibold text-[#3b4a45] mb-2 uppercase tracking-wide">
              Tenant email
            </label>
            <Input
              id="t3"
              type="email"
              disabled={isLocked}
              value={tenantEmail}
              onChange={(e) => onChangeField('tenantEmail', e.target.value)}
            />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

export default PartiesCard;
