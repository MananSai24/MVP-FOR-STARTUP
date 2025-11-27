import React, { FC, ReactNode } from 'react';

interface ComposeProvidersProps {
  components: Array<FC<{ children: ReactNode }>>;
  children: ReactNode;
}

const ComposeProviders: FC<ComposeProvidersProps> = ({ components, children }) =>
  components.reduceRight((memo, Component) => <Component>{memo}</Component>, children);

export default ComposeProviders;