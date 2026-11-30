import styled from '@emotion/styled';
import {
  badges,
  type Product,
  type Size,
  type Tone,
} from '../../../shared/products';

// `$` props are not HTML attributes, so styled() keeps them off the element.
type Sized = { $size: Size };

const Root = styled.article<Sized>`
  display: flex;
  flex-direction: column;
  gap: ${({ theme, $size }) => ($size === 'sm' ? theme.space[2] : theme.space[3])};
  padding: ${({ theme, $size }) => ($size === 'sm' ? theme.space[3] : theme.space[4])};
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.surface};
  color: ${({ theme }) => theme.color.text};
`;

const Media = styled.div`
  aspect-ratio: 4 / 3;
  border-radius: ${({ theme }) => theme.radius.sm};
  background: ${({ theme }) => theme.color.brandSoft};
`;

const Title = styled.h3<Sized>`
  margin: 0;
  font-size: ${({ theme, $size }) => ($size === 'sm' ? theme.size.md : theme.size.lg)};
  font-weight: 600;
  line-height: 1.3;
`;

const BadgeRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space[1]};
`;

const Badge = styled.span<{ $tone: Tone }>`
  padding: 2px ${({ theme }) => theme.space[2]};
  border-radius: ${({ theme }) => theme.radius.full};
  background: ${({ theme, $tone }) => theme.color[$tone]};
  color: ${({ theme, $tone }) => theme.color[`${$tone}Text`]};
  font-size: ${({ theme }) => theme.size.sm};
  font-weight: 600;
`;

const Note = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.muted};
  font-size: ${({ theme }) => theme.size.sm};
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
`;

const Price = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.brand};
  font-weight: 700;
`;

const Button = styled.button<Sized>`
  padding: ${({ theme, $size }) =>
    $size === 'sm'
      ? `${theme.space[1]} ${theme.space[2]}`
      : `${theme.space[2]} ${theme.space[3]}`};
  border: 0;
  border-radius: ${({ theme }) => theme.radius.sm};
  background: ${({ theme }) => theme.color.brand};
  color: ${({ theme }) => theme.color.onBrand};
  font: inherit;
  font-weight: 600;
  cursor: pointer;

  &:hover { background: ${({ theme }) => theme.color.brandHover}; }
  &:focus-visible { outline: 2px solid ${({ theme }) => theme.color.brand}; outline-offset: 2px; }
`;

type Props = { product: Product; size: Size };

export function Card({ product, size }: Props) {
  return (
    <Root $size={size}>
      <Media />
      <Title $size={size}>{product.name}</Title>
      <BadgeRow>
        {badges.map(({ tone, label }) => (
          <Badge key={tone} $tone={tone}>
            {label}
          </Badge>
        ))}
      </BadgeRow>
      <Note>{product.note}</Note>
      <Footer>
        <Price>{product.price}</Price>
        <Button type="button" $size={size}>
          Add to cart
        </Button>
      </Footer>
    </Root>
  );
}
